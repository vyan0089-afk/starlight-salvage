// Everything the player sees, painted on one canvas: the Reach, the Kestrel,
// the three-zone HUD (resource bar / map viewport / log + objective), the
// radar minimap, banners, the trade panel, and the title / pause / game-over
// screens. No rules live here — it only reads world.state and draws it.

import { CARGO, FIELD, FONT, FUEL, HUD, HULL, PALETTE, RELIC_NAMES } from './config.js';
import { createRandom } from './random.js';
import { fuelCost, maxCargo, maxFuel, score, travelWarning, upgradePrice } from './ship.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Bottom-panel action buttons: their hit boxes, shared with input handling. */
export const BUTTONS = [
  { id: 'scan', label: 'SCAN [S]', x: 1080, y: 668, w: 84, h: 34 },
  { id: 'mine', label: 'MINE [E]', x: 980, y: 668, w: 84, h: 34 },
  { id: 'trade', label: 'TRADE [T]', x: 880, y: 668, w: 84, h: 34 },
];

/** Trade panel rows (clickable); the renderer and main.js share this layout. */
export const TRADE_ROWS = [
  { id: 'sell', label: 'Sell all ore' },
  { id: 'fuel', label: 'Buy fuel' },
  { id: 'repair', label: 'Repair hull' },
  { id: 'tank', label: 'Upgrade: Tank +25' },
  { id: 'scanner', label: 'Upgrade: Scanner +90' },
  { id: 'engine', label: 'Upgrade: Engine −1 fuel' },
  { id: 'cargo', label: 'Upgrade: Cargo +10' },
];

const TRADE_PANEL = { x: 360, y: 150, w: 560, h: 420 };
const MINIMAP = { x: 1152, y: 72, w: 116, h: 88 };

/** Real planet photos (NASA, public domain), picked by a hash of the site
 * id — deterministic, and no RNG is consumed in the renderer, so staged
 * frames stay identical. Saturn keeps its rings: the photo is clipped to a
 * wide ellipse instead of a circle, so the ring band survives the clip. */
const PLANET_PHOTOS = [
  { key: 'planetJupiter', glow: 'rgba(253,186,116,0.35)', ring: false },
  { key: 'planetSaturn', glow: 'rgba(253,230,138,0.32)', ring: 'ellipse' },
  { key: 'planetMars', glow: 'rgba(252,165,165,0.32)', ring: false },
  { key: 'planetNeptune', glow: 'rgba(147,197,253,0.32)', ring: false },
  { key: 'planetUranus', glow: 'rgba(153,246,228,0.30)', ring: false },
  { key: 'planetMercury', glow: 'rgba(203,213,225,0.30)', ring: false },
];

/** Fallback look if a planet photo failed to load: the old layered gradient
 * disc, so the map never goes blank. Same hash pick as the photos. */
const PLANET_PALETTES = [
  { light: '#7dd3fc', dark: '#1d4ed8', band: 'rgba(255,255,255,0.30)', glow: 'rgba(125,211,252,0.35)' },
  { light: '#fda4af', dark: '#991b1b', band: 'rgba(255,255,255,0.22)', glow: 'rgba(253,164,175,0.30)' },
  { light: '#5eead4', dark: '#0f766e', band: 'rgba(255,255,255,0.25)', glow: 'rgba(94,234,212,0.30)' },
  { light: '#c4b5fd', dark: '#5b21b6', band: 'rgba(255,255,255,0.25)', glow: 'rgba(196,181,253,0.30)' },
];

function hashId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function spriteReady(img) {
  return img && img.complete && img.naturalWidth > 0;
}

function barColor(value, max) {
  const ratio = value / max;
  if (ratio <= 0.25) return PALETTE.red;
  if (ratio <= 0.55) return PALETTE.amber;
  return PALETTE.green;
}

export function createRenderer(canvas, images) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  // Background stars, seeded once so the sky never changes between frames.
  const stars = [];
  const starRandom = createRandom(987654321);
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: HUD.top + starRandom() * (HUD.bottom - HUD.top),
      r: 0.6 + starRandom() * 1.4,
      phase: starRandom() * Math.PI * 2,
    });
  }

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = `rgba(11,16,38,${alpha === undefined ? 0.92 : alpha})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function text(str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function resourceBar(label, value, max, x, y, width) {
    text(label, x, y + 7, `600 13px ${FONT.hud}`, PALETTE.muted);
    const barX = x + 52;
    const barW = width - 52;
    ctx.fillStyle = '#131a2e';
    ctx.fillRect(barX, y, barW, 12);
    ctx.fillStyle = barColor(value, max);
    ctx.fillRect(barX, y, Math.max(0, (barW * value) / max), 12);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(barX + 0.5, y + 0.5, barW - 1, 11);
    text(`${value}/${max}`, barX + barW + 6, y + 7, `400 14px ${FONT.mono}`, PALETTE.text);
  }

  function drawStarfield(elapsed) {
    const img = images.nebula;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, HUD.top, FIELD.width, HUD.bottom - HUD.top);
      ctx.fillStyle = 'rgba(5,8,16,0.55)';
      ctx.fillRect(0, HUD.top, FIELD.width, HUD.bottom - HUD.top);
    } else {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, HUD.top, FIELD.width, HUD.bottom - HUD.top);
    }
    for (const s of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + s.phase);
      ctx.fillStyle = `rgba(232,238,247,${(0.75 * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBelts(world) {
    for (const b of world.state.galaxy.belts) {
      ctx.strokeStyle = 'rgba(251,191,36,0.35)';
      ctx.setLineDash([2, 7]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const rock of b.rocks) {
        const rx = b.x1 + (b.x2 - b.x1) * rock.t + rock.off * 0.4;
        const ry = b.y1 + (b.y2 - b.y1) * rock.t + rock.off;
        const img = rock.r > 3.5 ? images.meteorBrown : images.meteorGrey;
        if (spriteReady(img)) {
          const size = rock.r * 4.4;
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rock.t * Math.PI * 2);
          ctx.drawImage(img, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(180,160,120,0.8)';
          ctx.beginPath();
          ctx.arc(rx, ry, rock.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  /** Solar flare, visible on the map itself: warning rings expanding from
   * the local star, then a red wash at the viewport edges while it is live.
   * Driven by elapsed time only, so staged frames stay deterministic. */
  function drawFlare(world, elapsed) {
    const st = world.state;
    if (st.flareState === 'calm') return;
    const home = world.currentSystem();
    if (st.flareState === 'warn') {
      const pulse = (elapsed % 1.6) / 1.6;
      ctx.strokeStyle = `rgba(251,191,36,${(0.7 * (1 - pulse)).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(home.x, home.y, 24 + pulse * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    } else {
      const glow = ctx.createRadialGradient(640, 330, 200, 640, 330, 700);
      const a = 0.1 + 0.05 * Math.sin(elapsed * 4);
      glow.addColorStop(0, 'rgba(248,113,113,0)');
      glow.addColorStop(1, `rgba(248,113,113,${a.toFixed(3)})`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, HUD.top, FIELD.width, HUD.bottom - HUD.top);
      ctx.strokeStyle = 'rgba(248,113,113,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(home.x, home.y, 30 + Math.sin(elapsed * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  function drawSiteIcon(site, elapsed, system) {
    const { x, y } = site;
    if (site.kind === 'planet') {
      const photo = PLANET_PHOTOS[hashId(site.id) % PLANET_PHOTOS.length];
      const img = images[photo.key];
      // The disc is 44 px across now (was 28): a real photo needs room to
      // read at full frame size, not only when zoomed. Clicks do not use
      // this radius — world.siteAt() keeps its fixed 26 px hit circle, so
      // the whole visible disc stays clickable and the pilot is untouched.
      const r = 22;
      // Atmosphere glow in the photo's own tint.
      const glow = ctx.createRadialGradient(x, y, 11, x, y, 34);
      glow.addColorStop(0, photo.glow);
      glow.addColorStop(1, 'rgba(5,8,16,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.fill();
      if (spriteReady(img)) {
        // The real photo, clipped to the disc (a wide ellipse for Saturn so
        // its rings survive the clip); the limb shadow is the same terminator
        // the old disc had, so the photo sits in the scene's lighting.
        ctx.save();
        ctx.beginPath();
        if (photo.ring === 'ellipse') ctx.ellipse(x, y, r * 1.45, r * 0.98, 0, 0, Math.PI * 2);
        else ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
        ctx.fillStyle = 'rgba(5,8,16,0.28)';
        ctx.beginPath();
        ctx.arc(x + 11, y + 11, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Fallback: the old layered gradient disc, so the map never goes
        // blank if a photo failed to load.
        const pal = PLANET_PALETTES[hashId(site.id) % PLANET_PALETTES.length];
        const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, r + 2);
        grad.addColorStop(0, pal.light);
        grad.addColorStop(1, pal.dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.band;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y + 3, r - 1, 3, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(5,8,16,0.28)';
        ctx.beginPath();
        ctx.arc(x + 11, y + 11, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(232,238,247,0.5)';
        ctx.beginPath();
        ctx.ellipse(x, y, r + 2, 5, -0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (site.kind === 'moon') {
      if (spriteReady(images.planetMoon)) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(images.planetMoon, x - 7, y - 7, 14, 14);
        ctx.fillStyle = 'rgba(5,8,16,0.20)';
        ctx.beginPath();
        ctx.arc(x + 4, y + 4, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(x - 2, y - 1, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (site.kind === 'station') {
      ctx.fillStyle = '#f2c94c';
      ctx.fillRect(x - 7, y - 7, 14, 14);
      ctx.strokeStyle = '#050810';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
      ctx.stroke();
      ctx.lineWidth = 1;
    } else if (site.kind === 'derelict') {
      if (spriteReady(images.enemy)) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.6);
        ctx.globalAlpha = 0.92;
        ctx.drawImage(images.enemy, -14, -13, 28, 25);
        ctx.restore();
      } else {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + 8, y + 7);
        ctx.lineTo(x - 8, y + 7);
        ctx.closePath();
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    } else {
      if (spriteReady(images.ufo)) {
        const pulse = 0.6 + 0.4 * Math.sin(elapsed * 3);
        const size = 26 + pulse * 4;
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.35 * pulse;
        ctx.drawImage(images.ufo, x - size / 2, y - size / 2, size, size);
        ctx.restore();
      } else {
        const pulse = 0.6 + 0.4 * Math.sin(elapsed * 3);
        ctx.strokeStyle = `rgba(232,160,255,${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y + 10);
        ctx.lineTo(x - 8, y);
        ctx.closePath();
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }
    // Radial direction from the system star. A relic's star and its name
    // stack along this ray — star nearer the site, name past the star —
    // so the star can never sit on top of the name (it used to cover the
    // "N" of SILENT VAULT on the cover). Purely visual.
    const dx = x - system.x;
    const dy = y - system.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const iconR = site.kind === 'planet' ? 22 : site.kind === 'moon' ? 7 : site.kind === 'station' ? 7 : 14;
    const hasRelic = site.relic && site.discovered;
    if (hasRelic) {
      const starOff = iconR + 12;
      if (spriteReady(images.star)) {
        ctx.drawImage(images.star, x + ux * starOff - 10, y + uy * starOff - 10, 20, 20);
      } else {
        text('★', x + ux * starOff, y + uy * starOff, `700 16px ${FONT.hud}`, PALETTE.gold, 'center');
      }
    }
    // The label sits radially outward from the star, so three sites in one
    // system print in three different directions instead of on each other.
    // A planet's label clears its bigger disc (22 + 12); a relic site's
    // label goes past its star (icon + 12 + 28).
    const labelOff = hasRelic ? iconR + 40 : site.kind === 'planet' ? 34 : 26;
    text(site.name.toUpperCase(), x + ux * labelOff, y + uy * labelOff, `600 11px ${FONT.hud}`, PALETTE.muted, 'center');
  }

  function drawMap(world, elapsed, view) {
    const st = world.state;
    drawStarfield(elapsed);
    drawBelts(world);
    drawFlare(world, elapsed);

    // Travel preview: dashed line + fuel cost before the player commits.
    if (view.selectedId !== null && view.selectedId !== undefined && st.mode === 'map') {
      const from = world.currentSystem();
      const to = st.galaxy.systems[view.selectedId];
      if (to && to.id !== from.id) {
        const cost = fuelCost(st.ship, from, to);
        const warning = travelWarning(st.ship, from, to);
        const afford = warning !== 'cannot';
        ctx.strokeStyle = warning === 'low' ? 'rgba(251,191,36,0.8)' : afford ? 'rgba(77,208,225,0.8)' : 'rgba(248,113,113,0.8)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const mx = (from.x + to.x) / 2;
        const my = (from.y + to.y) / 2;
        panel(mx - 52, my - 26, 104, 22, 0.95);
        text(`JUMP · ${cost} FUEL${warning === 'low' ? ' · LOW' : ''}`, mx, my - 15, `600 13px ${FONT.hud}`, warning === 'low' ? PALETTE.amber : afford ? PALETTE.cyan : PALETTE.red, 'center');
      }
    }

    for (const s of st.galaxy.systems) {
      // Slingshot ring: the gold circle a jump can borrow fuel from.
      ctx.strokeStyle = 'rgba(242,201,76,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 78, 0, Math.PI * 2);
      ctx.stroke();
      const grad = ctx.createRadialGradient(s.x - 4, s.y - 4, 2, s.x, s.y, s.starRadius + 6);
      grad.addColorStop(0, '#fff7e0');
      grad.addColorStop(0.35, s.starColor);
      grad.addColorStop(1, 'rgba(5,8,16,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.starRadius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.starColor;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.starRadius, 0, Math.PI * 2);
      ctx.fill();
      if (s.id === st.systemId) {
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.starRadius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (view.hoverId === s.id || view.selectedId === s.id) {
        ctx.strokeStyle = PALETTE.text;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.starRadius + 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const labelColor = s.isHome ? PALETTE.gold : PALETTE.text;
      // A scanned site icon can sit on the system-name line — Widow's
      // Lantern's planet covers the "W" — so drop the label below the icon
      // and below the site's own name label when one is in the way. Purely
      // visual: positions, clicks and the pilot never see this.
      let labelY = s.y + s.starRadius + 30;
      if (s.id === st.systemId) {
        for (const site of s.sites) {
          if (!site.scanned) continue;
          // Keep in step with drawSiteIcon: the planet disc is 22 now
          // (was 14), so its avoidance radius grows with it, and the
          // site-label offset below is the same one drawSiteIcon uses.
          const iconR = site.kind === 'planet' ? 28 : site.kind === 'moon' ? 7 : 10;
          const dx = site.x - s.x;
          const dy = site.y - labelY;
          if (Math.abs(dx) < 90 && Math.abs(dy) < iconR + 12) {
            const len = Math.hypot(site.x - s.x, site.y - s.y) || 1;
            const siteIconR = site.kind === 'planet' ? 22 : site.kind === 'moon' ? 7 : site.kind === 'station' ? 7 : 14;
            const siteHasRelic = site.relic && site.discovered;
            const siteLabelOff = siteHasRelic ? siteIconR + 40 : site.kind === 'planet' ? 34 : 26;
            const siteLabelY = site.y + ((site.y - s.y) / len) * siteLabelOff;
            labelY = Math.max(labelY, site.y + iconR + 14, siteLabelY + 16);
          }
        }
      }
      text(s.name.toUpperCase(), s.x, labelY, `700 14px ${FONT.hud}`, labelColor, 'center');
      if (s.isHome) text('HOME PORT', s.x, labelY + 14, `600 10px ${FONT.hud}`, PALETTE.muted, 'center');
      for (const site of s.sites) {
        if (site.scanned && s.id === st.systemId) drawSiteIcon(site, elapsed, s);
        else if (site.scanned && s.id !== st.systemId) {
          ctx.fillStyle = PALETTE.muted;
          ctx.beginPath();
          ctx.arc(site.x, site.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Echo scan pulse.
    if (st.scan) {
      const progress = st.scan.age / 1.6;
      ctx.strokeStyle = `rgba(77,208,225,${(0.9 * (1 - progress)).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.scan.x, st.scan.y, Math.max(1, st.scan.range * progress), 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    // Particles (thrust, mining sparks).
    for (const p of st.particles) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawShip(world, elapsed);
    drawMinimap(world);
  }

  function drawShip(world, elapsed) {
    const st = world.state;
    const pos = world.shipPosition();
    ctx.save();
    ctx.translate(pos.x, pos.y);
    // The Kestrel flies nose-right while travelling, nose-up at rest.
    const angle = st.mode === 'travel' && st.travel ? Math.atan2(st.travel.to.y - st.travel.from.y, st.travel.to.x - st.travel.from.x) : -Math.PI / 2;
    ctx.rotate(angle + Math.PI / 2);
    // The sprite faces up in its file, matching this rotation; the damage
    // state shows on the hull itself as it wears down.
    const hull = st.ship.hull;
    const sprite = hull > 66 ? images.ship : hull > 40 ? images.shipDmg1 : hull > 20 ? images.shipDmg2 : images.shipDmg3;
    if (spriteReady(sprite)) {
      // Engine flame: Kenney fire frames cycle with elapsed time.
      const fire = images[`fire${Math.floor(elapsed * 10) % 4}`];
      if (spriteReady(fire)) ctx.drawImage(fire, -8, 8, 16, 40);
      ctx.drawImage(sprite, -24, -18, 48, 36);
    } else {
      const flame = st.mode === 'travel' ? 10 + Math.sin(elapsed * 40) * 4 : 4 + Math.sin(elapsed * 8) * 1.5;
      ctx.fillStyle = PALETTE.thrust;
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.lineTo(0, 10 + flame);
      ctx.lineTo(4, 10);
      ctx.closePath();
      ctx.fill();
      // Hull: a slim dart with swept fins — an original silhouette.
      ctx.fillStyle = PALETTE.ship;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(4, 2);
      ctx.lineTo(11, 10);
      ctx.lineTo(4, 7);
      ctx.lineTo(-4, 7);
      ctx.lineTo(-11, 10);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(0, -6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (st.mode === 'mine' && st.mine) {
      const progress = st.mine.age / 3;
      ctx.fillStyle = '#131a2e';
      ctx.fillRect(pos.x - 30, pos.y - 34, 60, 7);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(pos.x - 30, pos.y - 34, 60 * progress, 7);
      // Mining laser: a short beam under the ship, flickering with elapsed.
      if (spriteReady(images.laser)) {
        ctx.save();
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(elapsed * 20);
        ctx.translate(pos.x, pos.y + 14);
        ctx.rotate(Math.PI);
        ctx.drawImage(images.laser, -5, 0, 9, 40);
        ctx.restore();
      }
      // Dark backing so the label reads even over a nearby site label.
      panel(pos.x - 95, pos.y - 58, 190, 20, 0.92);
      text(`MINING ${st.mine.site.name.toUpperCase()}`, pos.x, pos.y - 48, `600 12px ${FONT.hud}`, PALETTE.gold, 'center');
    }
  }

  function drawMinimap(world) {
    const st = world.state;
    panel(MINIMAP.x, MINIMAP.y, MINIMAP.w, MINIMAP.h, 0.9);
    text('RADAR', MINIMAP.x + 6, MINIMAP.y + 9, `600 10px ${FONT.hud}`, PALETTE.muted);
    const sx = MINIMAP.w / FIELD.width;
    const sy = MINIMAP.h / (HUD.bottom - HUD.top);
    for (const s of st.galaxy.systems) {
      const px = MINIMAP.x + s.x * sx;
      const py = MINIMAP.y + (s.y - HUD.top) * sy;
      ctx.fillStyle = s.isHome ? PALETTE.gold : s.starColor;
      ctx.beginPath();
      ctx.arc(px, py, s.id === st.systemId ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const pos = world.shipPosition();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(MINIMAP.x + pos.x * sx, MINIMAP.y + (pos.y - HUD.top) * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTopBar(world) {
    const st = world.state;
    const ship = st.ship;
    panel(0, 0, FIELD.width, HUD.top, 0.95);
    text('STARLIGHT SALVAGE', 16, 20, `700 17px ${FONT.display}`, PALETTE.text);
    text('VEIL REACH', 16, 42, `600 11px ${FONT.hud}`, PALETTE.muted);
    resourceBar('FUEL', ship.fuel, maxFuel(ship), 250, 14, 190);
    resourceBar('HULL', ship.hull, 100, 250, 40, 190);
    text('CARGO', 520, 21, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${ship.cargo}/${maxCargo(ship)} ore`, 575, 21, `400 15px ${FONT.mono}`, PALETTE.text);
    text('CREDITS', 520, 47, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${ship.credits} cr`, 575, 47, `400 15px ${FONT.mono}`, PALETTE.gold);
    text('DAY', 700, 21, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${ship.days}`, 745, 21, `400 15px ${FONT.mono}`, PALETTE.text);
    text('RELICS', 700, 47, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${ship.relics}/${RELIC_NAMES.length}  ${'★'.repeat(ship.relics)}${'☆'.repeat(RELIC_NAMES.length - ship.relics)}`, 745, 47, `400 15px ${FONT.mono}`, PALETTE.gold);
    text('SCORE', 920, 21, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${score(ship)}`, 975, 21, `400 15px ${FONT.mono}`, PALETTE.text);
    text('SEED', 920, 47, `600 13px ${FONT.hud}`, PALETTE.muted);
    text(`${st.seed}`, 975, 47, `400 15px ${FONT.mono}`, PALETTE.muted);
    if (st.flareState !== 'calm') {
      const label = st.flareState === 'warn' ? '⚠ FLARE INCOMING' : '⚠ SOLAR FLARE LIVE';
      text(label, 1120, 32, `700 14px ${FONT.hud}`, PALETTE.red, 'center');
    }
  }

  function drawBottomPanel(world, view) {
    const st = world.state;
    const ship = st.ship;
    panel(0, HUD.bottom, FIELD.width, FIELD.height - HUD.bottom, 0.95);
    // Discovery log (left).
    text('DISCOVERY LOG', 16, HUD.bottom + 16, `700 13px ${FONT.hud}`, PALETTE.cyan);
    const lines = st.log.slice(-4);
    lines.forEach((entry, i) => {
      const color = entry.kind === 'relic' ? PALETTE.gold : entry.kind === 'warn' ? PALETTE.amber : entry.kind === 'discover' ? PALETTE.cyan : PALETTE.text;
      text(`D${entry.day}  ${entry.text}`, 16, HUD.bottom + 40 + i * 19, `500 14px ${FONT.hud}`, color);
    });
    // Objective (middle).
    const objective = ship.relics >= RELIC_NAMES.length
      ? 'ALL RELICS FOUND — RETURN TO HALCYON'
      : `OBJECTIVE: RECOVER ${RELIC_NAMES.length - ship.relics} MORE RELIC${RELIC_NAMES.length - ship.relics === 1 ? '' : 'S'} — ${world.currentSystem().name.toUpperCase()}`;
    text('OBJECTIVE', 560, HUD.bottom + 16, `700 13px ${FONT.hud}`, PALETTE.gold);
    text(objective, 560, HUD.bottom + 40, `600 14px ${FONT.hud}`, PALETTE.text);
    const hint = tutorialHint(world);
    if (hint) text(hint, 560, HUD.bottom + 62, `500 13px ${FONT.hud}`, PALETTE.cyan);
    // Action buttons (right).
    for (const b of BUTTONS) {
      const enabled = buttonEnabled(b.id, world);
      ctx.fillStyle = enabled ? (view.hoverButton === b.id ? '#1d2a4a' : '#131a2e') : '#0a0e1c';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = enabled ? PALETTE.cyan : PALETTE.panelEdge;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
      text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, `600 13px ${FONT.hud}`, enabled ? PALETTE.text : PALETTE.muted, 'center');
    }
    text('P pause · M mute · R restart', 560, HUD.bottom + 104, `500 12px ${FONT.hud}`, PALETTE.muted);
  }

  function tutorialHint(world) {
    const step = world.state.tutorial;
    if (step === 0) return 'STEP 1 — Press S or SCAN: ping the echo to reveal sites.';
    if (step === 1) return 'STEP 2 — Click a system: the jump cost shows first. Gold rings give fuel back.';
    if (step === 2) return 'STEP 3 — Click a revealed site, then MINE [E] to dig ore.';
    if (step === 3) return 'STEP 4 — Dock at a station [T]: sell ore, buy fuel, upgrade.';
    return '';
  }

  function buttonEnabled(id, world) {
    const st = world.state;
    if (st.phase !== 'play' || st.mode !== 'map') return false;
    if (id === 'scan') return st.scanCooldown <= 0;
    if (id === 'mine') return world.currentSystem().sites.some((s) => s.scanned);
    if (id === 'trade') return world.stationHere() !== null;
    return false;
  }

  function drawBanner(world) {
    const b = world.state.banner;
    if (!b) return;
    const alpha = Math.min(1, 3.2 - b.age);
    ctx.globalAlpha = Math.max(0, alpha);
    const color = b.kind === 'relic' ? PALETTE.gold : b.kind === 'warn' ? PALETTE.amber : PALETTE.cyan;
    // A slim strip at the top of the viewport, not a box in the middle: the
    // old centred banner covered system labels behind it for 3.2 seconds.
    // Systems sit at y >= 120, so this strip (70..120) stays clear of them.
    panel(340, 70, 600, 50, 0.95);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(340.5, 70.5, 599, 49);
    ctx.lineWidth = 1;
    text(b.text, 640, 90, `700 20px ${FONT.display}`, color, 'center');
    text(b.sub, 640, 108, `500 12px ${FONT.hud}`, PALETTE.text, 'center');
    ctx.globalAlpha = 1;
  }

  function drawTradePanel(world) {
    const st = world.state;
    const ship = st.ship;
    ctx.fillStyle = 'rgba(5,8,16,0.72)';
    ctx.fillRect(0, HUD.top, FIELD.width, HUD.bottom - HUD.top);
    panel(TRADE_PANEL.x, TRADE_PANEL.y, TRADE_PANEL.w, TRADE_PANEL.h, 0.98);
    text('HALCYON RING — TRADE', TRADE_PANEL.x + 24, TRADE_PANEL.y + 28, `700 20px ${FONT.display}`, PALETTE.gold);
    text(`Credits ${ship.credits} cr · Cargo ${ship.cargo}/${maxCargo(ship)} ore · Fuel ${ship.fuel}/${maxFuel(ship)} · Hull ${ship.hull}/100`, TRADE_PANEL.x + 24, TRADE_PANEL.y + 56, `500 14px ${FONT.hud}`, PALETTE.text);
    TRADE_ROWS.forEach((row, i) => {
      const y = TRADE_PANEL.y + 84 + i * 44;
      const price = tradeRowPrice(row.id, world);
      const afford = price !== null && ship.credits >= price;
      const isSell = row.id === 'sell';
      const usable = isSell ? ship.cargo > 0 : afford;
      ctx.fillStyle = usable ? '#131a2e' : '#0a0e1c';
      ctx.fillRect(TRADE_PANEL.x + 16, y, TRADE_PANEL.w - 32, 36);
      ctx.strokeStyle = usable ? PALETTE.panelEdge : '#0a0e1c';
      ctx.strokeRect(TRADE_PANEL.x + 16.5, y + 0.5, TRADE_PANEL.w - 33, 35);
      text(`${i + 1}  ${row.label}`, TRADE_PANEL.x + 30, y + 19, `600 15px ${FONT.hud}`, usable ? PALETTE.text : PALETTE.muted);
      const right = tradeRowRight(row.id, world);
      text(right, TRADE_PANEL.x + TRADE_PANEL.w - 30, y + 19, `400 14px ${FONT.mono}`, usable ? PALETTE.gold : PALETTE.muted, 'right');
    });
    text('Click a row or press 1–7 · T / Esc to close', TRADE_PANEL.x + 24, TRADE_PANEL.y + TRADE_PANEL.h - 18, `500 13px ${FONT.hud}`, PALETTE.muted);
  }

  function tradeRowPrice(id, world) {
    const ship = world.state.ship;
    if (id === 'sell') return 0;
    if (id === 'fuel') return FUEL.price;
    if (id === 'repair') return HULL.price;
    return upgradePrice(ship, id);
  }

  function tradeRowRight(id, world) {
    const ship = world.state.ship;
    if (id === 'sell') return ship.cargo > 0 ? `+${ship.cargo * CARGO.orePrice} cr` : 'empty hold';
    if (id === 'fuel') return ship.fuel >= maxFuel(ship) ? 'tank full' : `${FUEL.price} cr / unit`;
    if (id === 'repair') return ship.hull >= 100 ? 'hull full' : '2 cr / point';
    const price = upgradePrice(ship, id);
    if (price === null) return 'MAXED';
    return `${price} cr`;
  }

  function drawTitle(world, best) {
    const img = images.bubble;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = 'rgba(5,8,16,0.62)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    text('STARLIGHT', 640, 150, `700 64px ${FONT.display}`, PALETTE.text, 'center');
    text('SALVAGE', 640, 222, `700 64px ${FONT.display}`, PALETTE.gold, 'center');
    text('The Veil Reach has been silent for forty years. Map it. Recover the three relics. Come home.', 640, 272, `500 17px ${FONT.hud}`, PALETTE.text, 'center');
    panel(340, 310, 600, 190, 0.92);
    text('HOW TO FLY', 640, 336, `700 15px ${FONT.hud}`, PALETTE.cyan, 'center');
    text('S — echo scan reveals sites · Click a system to jump (fuel cost shows first)', 640, 366, `500 15px ${FONT.hud}`, PALETTE.text, 'center');
    text('Fly through a star’s gold ring: a slingshot gives fuel back', 640, 392, `500 15px ${FONT.hud}`, PALETTE.text, 'center');
    text('E — mine a revealed site · T — trade at a station · Arrows — nudge the ship', 640, 418, `500 15px ${FONT.hud}`, PALETTE.text, 'center');
    text('Win: 3 relics + return to Halcyon · Lose: fuel 0 stranded, or hull 0', 640, 444, `500 15px ${FONT.hud}`, PALETTE.amber, 'center');
    text('CLICK OR PRESS SPACE TO BEGIN', 640, 540, `700 20px ${FONT.display}`, PALETTE.cyan, 'center');
    text(`Best score ${best} · Seed ${world.state.seed} · No combat, no network — just the map`, 640, 580, `500 14px ${FONT.hud}`, PALETTE.muted, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,8,16,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 320, `700 44px ${FONT.display}`, PALETTE.text, 'center');
    text('P — resume · M — mute · R — restart', 640, 372, `500 16px ${FONT.hud}`, PALETTE.muted, 'center');
  }

  function drawOver(world, best) {
    const st = world.state;
    const ship = st.ship;
    const won = st.phase === 'won';
    const img = won ? images.earth : images.bgPurple;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = 'rgba(5,8,16,0.68)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = 'rgba(5,8,16,0.88)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    panel(290, 130, 700, 440, 0.96);
    if (won) {
      text('THE REACH REMEMBERS YOU', 640, 190, `700 34px ${FONT.display}`, PALETTE.gold, 'center');
      text('All three relics home at last. The map is complete.', 640, 232, `500 16px ${FONT.hud}`, PALETTE.text, 'center');
    } else {
      text(st.loseReason === 'stranded' ? 'ADRIFT IN THE DARK' : 'THE KESTREL IS LOST', 640, 190, `700 34px ${FONT.display}`, PALETTE.red, 'center');
      text(st.loseReason === 'stranded'
        ? 'Fuel empty, no station in reach. The Reach keeps its silence.'
        : 'Hull zero. The Kestrel breaks apart among the stars.', 640, 232, `500 16px ${FONT.hud}`, PALETTE.text, 'center');
    }
    const rows = [
      ['SCORE', `${score(ship)}  (best ${best})`],
      ['DAYS', `${ship.days}`],
      ['DISCOVERIES', `${ship.discoveries}`],
      ['RELICS', `${ship.relics}/${RELIC_NAMES.length}`],
      ['JUMPS', `${st.stats.jumps} · SLINGSHOTS ${st.stats.slingshots}`],
      ['SEED', `${st.seed}`],
    ];
    rows.forEach((row, i) => {
      const y = 278 + i * 28;
      text(row[0], 360, y, `600 15px ${FONT.hud}`, PALETTE.muted);
      text(row[1], 920, y, `400 16px ${FONT.mono}`, PALETTE.text, 'right');
    });
    text('DISCOVERY LOG', 360, 462, `700 13px ${FONT.hud}`, PALETTE.cyan);
    st.log.slice(-3).forEach((entry, i) => {
      text(`D${entry.day}  ${entry.text}`, 360, 484 + i * 18, `500 13px ${FONT.hud}`, PALETTE.text);
    });
    text('PRESS R TO FLY AGAIN', 640, 552, `700 18px ${FONT.display}`, PALETTE.cyan, 'center');
  }

  function draw(world, screen, best, view) {
    const state = world.state;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const elapsed = state.elapsed;
    // Screen shake: translate the whole frame by a decaying offset. The offset
    // is a function of elapsed time only, so a staged frame is deterministic.
    ctx.save();
    if (state.shake > 0.5) {
      const mag = state.shake;
      ctx.translate(Math.sin(elapsed * 91.7 + 1.3) * mag * 0.5, Math.cos(elapsed * 83.1 + 4.1) * mag * 0.5);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(world, best);
    } else {
      drawMap(world, elapsed, view);
      drawTopBar(world);
      drawBottomPanel(world, view);
      drawBanner(world);
      if (state.tradeOpen) drawTradePanel(world);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(world, best);
    }
    ctx.restore();
  }

  return { draw, tradePanelRect: () => ({ ...TRADE_PANEL }), minimapRect: () => ({ ...MINIMAP }) };
}
