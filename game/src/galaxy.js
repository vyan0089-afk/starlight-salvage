// The Veil Reach: twelve named systems, their sites, the asteroid belts between
// them, and the three hidden relics — all built from one seed, so a run can be
// replayed and shared. Pure data, no drawing, no browser.

import { FIELD, HUD, RELICS, RELIC_NAMES, SITE_KINDS, SITE_PREFIX, SITE_SUFFIX, SYSTEM_NAMES } from './config.js';
import { int, pick, range, shuffle } from './random.js';

const MIN_SYSTEM_GAP = 150;
const STAR_COLORS = ['#ffd9a0', '#ffb36b', '#9fd8ff', '#f2c94c', '#e8a0ff'];

/** Distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** Does the segment (ax,ay)-(bx,by) pass within `radius` of (px,py)? */
export function segmentNearPoint(ax, ay, bx, by, px, py, radius) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy) <= radius;
}

/** Does the segment (ax,ay)-(bx,by) cross the belt's thick line? */
export function segmentCrossesBelt(ax, ay, bx, by, belt) {
  const midX = (belt.x1 + belt.x2) / 2;
  const midY = (belt.y1 + belt.y2) / 2;
  const half = belt.length / 2 + 26;
  const ang = Math.atan2(belt.y2 - belt.y1, belt.x2 - belt.x1);
  const cos = Math.cos(-ang);
  const sin = Math.sin(-ang);
  // Rotate the segment into the belt's frame and test the axis-aligned box.
  const rx = (x, y) => (x - midX) * cos - (y - midY) * sin;
  const ry = (x, y) => (x - midX) * sin + (y - midY) * cos;
  const x1 = rx(ax, ay);
  const y1 = ry(ax, ay);
  const x2 = rx(bx, by);
  const y2 = ry(bx, by);
  if (Math.max(x1, x2) < -half || Math.min(x1, x2) > half) return false;
  if (Math.max(y1, y2) < -26 || Math.min(y1, y2) > 26) return false;
  return true;
}

function siteName(random, used) {
  for (let tries = 0; tries < 20; tries += 1) {
    const name = `${pick(random, SITE_PREFIX)} ${pick(random, SITE_SUFFIX)}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const name = `${pick(random, SITE_PREFIX)} ${pick(random, SITE_SUFFIX)} ${int(random, 2, 9)}`;
  used.add(name);
  return name;
}

/**
 * Build the Reach from a seeded random. Home (Halcyon) sits at the west edge;
 * the three relics hide at the three systems farthest from home, so the map
 * rewards going further. Every system is reachable: positions keep a minimum
 * gap and the travel graph is complete (any system can be jumped to directly).
 */
export function generateGalaxy(random) {
  const usedNames = new Set();
  const systems = [];
  const placed = [];

  for (let index = 0; index < SYSTEM_NAMES.length; index += 1) {
    let x;
    let y;
    let ok = false;
    for (let tries = 0; tries < 200 && !ok; tries += 1) {
      if (index === 0) {
        x = 150;
        y = (HUD.top + HUD.bottom) / 2;
      } else {
        x = range(random, 240, FIELD.width - 80);
        y = range(random, HUD.top + 56, HUD.bottom - 56);
      }
      ok = placed.every((p) => distance(x, y, p.x, p.y) >= MIN_SYSTEM_GAP);
    }
    if (!ok) {
      x = range(random, 240, FIELD.width - 80);
      y = range(random, HUD.top + 56, HUD.bottom - 56);
    }
    placed.push({ x, y });
    const isHome = index === 0;
    const system = {
      id: index,
      name: SYSTEM_NAMES[index],
      x,
      y,
      starColor: pick(random, STAR_COLORS),
      starRadius: isHome ? 17 : int(random, 12, 16),
      isHome,
      sites: [],
    };
    // Home always holds a station (trade + refuel); other systems hold 1-3 sites.
    const siteCount = isHome ? 1 : int(random, 1, 3);
    const kinds = shuffle(random, Object.keys(SITE_KINDS));
    for (let s = 0; s < siteCount; s += 1) {
      const kind = isHome ? 'station' : kinds[s % kinds.length];
      const angle = range(random, 0, Math.PI * 2);
      const orbit = isHome ? 0 : range(random, 46, 78);
      system.sites.push({
        id: `${index}-${s}`,
        name: isHome ? 'Halcyon Ring' : siteName(random, usedNames),
        kind,
        x: system.x + Math.cos(angle) * orbit,
        y: system.y + Math.sin(angle) * orbit,
        richness: SITE_KINDS[kind].ore + int(random, 0, 2),
        hazard: kind === 'anomaly' || kind === 'derelict',
        scanned: isHome,
        discovered: false,
        relic: null,
      });
    }
    systems.push(system);
  }

  // Relics hide at the three systems farthest from home, one per system, on
  // their richest site — the deep map is where the win lives.
  const far = systems
    .filter((s) => !s.isHome)
    .map((s) => ({ system: s, d: distance(s.x, s.y, systems[0].x, systems[0].y) }))
    .sort((a, b) => b.d - a.d)
    .slice(0, RELICS);
  far.forEach((entry, i) => {
    const best = entry.system.sites.reduce((a, b) => (b.richness >= a.richness ? b : a));
    best.relic = RELIC_NAMES[i];
    best.hazard = true;
  });

  // Guarantee one more station besides home, at a mid-distance system, so
  // refuelling is never a single point of failure on the far side.
  const mid = systems
    .filter((s) => !s.isHome && !far.some((f) => f.system === s))
    .sort((a, b) => distance(a.x, a.y, systems[0].x, systems[0].y) - distance(b.x, b.y, systems[0].x, systems[0].y));
  const midPick = mid[Math.floor(mid.length / 2)];
  if (midPick && !midPick.sites.some((s) => s.kind === 'station')) {
    const site = midPick.sites[0];
    site.kind = 'station';
    site.name = `${site.name.split(' ')[0]} Ring`;
    site.richness = 0;
    site.hazard = false;
    site.scanned = false;
  }

  // Three asteroid belts slung between systems; crossing one can scrape the hull.
  const belts = [];
  for (let i = 0; i < 3; i += 1) {
    const a = systems[int(random, 1, systems.length - 1)];
    const b = systems[int(random, 1, systems.length - 1)];
    if (a === b) continue;
    const mx = (a.x + b.x) / 2 + range(random, -60, 60);
    const my = (a.y + b.y) / 2 + range(random, -40, 40);
    const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2 + range(random, -0.4, 0.4);
    const len = range(random, 130, 210);
    belts.push({
      x1: mx - (Math.cos(ang) * len) / 2,
      y1: my - (Math.sin(ang) * len) / 2,
      x2: mx + (Math.cos(ang) * len) / 2,
      y2: my + (Math.sin(ang) * len) / 2,
      length: len,
      rocks: Array.from({ length: 9 }, (_, k) => ({
        t: (k + 0.5) / 9,
        off: range(random, -16, 16),
        r: range(random, 2, 5),
      })),
    });
  }

  return { systems, belts, homeId: 0 };
}
