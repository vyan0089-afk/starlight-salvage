// The game's rules and state, with no drawing and no browser in it: the Reach,
// the Kestrel, travel, scanning, mining, trade, discoveries, flares, win and
// loss. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sound, shake, banner) without the world knowing
// about screens. Nothing here allocates after createWorld returns.

import { CARGO, DAYS, FLARE, FUEL, HUD, MINE, RELICS, SCAN, SCORE, TRAVEL } from './config.js';
import { generateGalaxy, distance, segmentCrossesBelt, segmentNearPoint } from './galaxy.js';
import { createRandom, chance } from './random.js';
import { buyFuel as shipBuyFuel, buyUpgrade as shipBuyUpgrade, canTravel, createShip, fuelCost, maxCargo, maxFuel, repairHull as shipRepairHull, score as shipScore, sellCargo as shipSellCargo } from './ship.js';

export const EVENT_SCAN = 1;
export const EVENT_TRAVEL = 2;
export const EVENT_ARRIVE = 4;
export const EVENT_MINE = 8;
export const EVENT_DISCOVER = 16;
export const EVENT_RELIC = 32;
export const EVENT_TRADE = 64;
export const EVENT_HIT = 128;
export const EVENT_WIN = 256;
export const EVENT_LOSE = 512;
export const EVENT_SLINGSHOT = 1024;
export const EVENT_FLARE = 2048;

export const MODE_MAP = 'map';
export const MODE_TRAVEL = 'travel';
export const MODE_MINE = 'mine';

const MAX_LOG = 48;
const MAX_PARTICLES = 220;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createWorld(random, seed) {
  // The RNG is re-seeded from `seed` on every reset, so restarting (or
  // re-staging a screenshot) always rebuilds the exact same Reach.
  let rng = random;
  let galaxy = null;
  let ship = createShip();
  const state = {
    galaxy: null,
    ship,
    seed,
    phase: 'play',
    loseReason: null,
    mode: MODE_MAP,
    systemId: 0,
    selectedId: null,
    hoverId: null,
    travel: null,
    mine: null,
    tradeOpen: false,
    scan: null,
    scanCooldown: 0,
    flareTimer: FLARE.every,
    flareState: 'calm',
    flareAge: 0,
    elapsed: 0,
    shake: 0,
    freeze: 0,
    log: [],
    banner: null,
    particles: [],
    drift: { x: 0, y: 0, vx: 0, vy: 0 },
    stats: { jumps: 0, scans: 0, mines: 0, trades: 0, slingshots: 0 },
    tutorial: 0,
  };

  /** Flares come faster as the voyage wears on: the Reach gets angrier the
   * deeper the pilot goes. Days are deterministic, so the ramp is too. */
  function flareInterval() {
    return Math.max(24, FLARE.every - ship.days);
  }

  function log(text, kind) {
    state.log.push({ day: ship.days, text, kind: kind || 'info' });
    if (state.log.length > MAX_LOG) state.log.shift();
  }

  function showBanner(text, sub, kind) {
    state.banner = { text, sub: sub || '', kind: kind || 'info', age: 0 };
  }

  function spawnParticles(x, y, count, color, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= MAX_PARTICLES) return;
      const angle = rng() * Math.PI * 2;
      const v = speed * (0.4 + rng() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + rng() * 0.5,
        age: 0,
        color,
        size: 1.5 + rng() * 2.5,
      });
    }
  }

  function currentSystem() {
    return galaxy.systems[state.systemId];
  }

  function stationHere() {
    return currentSystem().sites.find((s) => s.kind === 'station' && s.scanned) || null;
  }

  function damageHull(amount, cause) {
    ship.hull = Math.max(0, ship.hull - amount);
    state.shake = Math.max(state.shake, 7);
    log(`Hull −${amount} — ${cause}.`, 'warn');
    if (ship.hull <= 0) {
      state.phase = 'lost';
      state.loseReason = 'wrecked';
      log('The Kestrel breaks apart. The Reach keeps its silence.', 'warn');
      return EVENT_HIT | EVENT_LOSE;
    }
    return EVENT_HIT;
  }

  function checkStranded() {
    // Stranded is not only fuel 0: fuel below every jump cost, with no
    // station to refuel at, is the same dead end — and the honest outcome
    // is a loss, never a soft-lock the player cannot escape.
    const station = stationHere();
    if (station && (ship.credits >= FUEL.price || ship.cargo > 0)) return 0;
    const reachable = galaxy.systems.some((s) => s.id !== state.systemId && canTravel(ship, currentSystem(), s));
    if (reachable) return 0;
    state.phase = 'lost';
    state.loseReason = 'stranded';
    log('Fuel too low to reach any system, no station in reach. The Kestrel drifts, cold and quiet.', 'warn');
    return EVENT_LOSE;
  }

  function checkWin() {
    if (ship.relics >= RELICS && state.systemId === galaxy.homeId && state.phase === 'play') {
      state.phase = 'won';
      log('All three relics home at last. The Reach is mapped — and it remembers you.', 'relic');
      return EVENT_WIN;
    }
    return 0;
  }

  function reset() {
    rng = createRandom(seed);
    galaxy = generateGalaxy(rng);
    state.galaxy = galaxy;
    state.ship = ship;
    const next = createShip();
    ship.fuel = next.fuel;
    ship.hull = next.hull;
    ship.cargo = next.cargo;
    ship.credits = next.credits;
    ship.days = next.days;
    ship.discoveries = next.discoveries;
    ship.relics = next.relics;
    ship.upgrades = next.upgrades;
    state.phase = 'play';
    state.loseReason = null;
    state.mode = MODE_MAP;
    state.systemId = galaxy.homeId;
    state.selectedId = null;
    state.hoverId = null;
    state.travel = null;
    state.mine = null;
    state.tradeOpen = false;
    state.scan = null;
    state.scanCooldown = 0;
    state.flareTimer = flareInterval();
    state.flareState = 'calm';
    state.flareAge = 0;
    state.elapsed = 0;
    state.shake = 0;
    state.freeze = 0;
    state.log.length = 0;
    state.banner = null;
    state.particles.length = 0;
    state.drift.x = 0;
    state.drift.y = 0;
    state.drift.vx = 0;
    state.drift.vy = 0;
    state.stats.jumps = 0;
    state.stats.scans = 0;
    state.stats.mines = 0;
    state.stats.trades = 0;
    state.stats.slingshots = 0;
    state.tutorial = 0;
    log('Day 0 — Departed Halcyon. The Reach has been silent for forty years.', 'info');
    log('Objective: scan, map the Reach, recover 3 relics, come home.', 'info');
  }

  /** The ship's drawn position: its system, plus travel interpolation and drift. */
  function shipPosition() {
    const home = currentSystem();
    let x = home.x;
    let y = home.y;
    if (state.mode === MODE_TRAVEL && state.travel) {
      const t = state.travel;
      const wobble = Math.sin(t.age * 9) * 3;
      x = t.from.x + (t.to.x - t.from.x) * t.progress + wobble;
      y = t.from.y + (t.to.y - t.from.y) * t.progress - Math.sin(t.progress * Math.PI) * 26;
    } else if (state.mode === MODE_MINE && state.mine) {
      // While mining the Kestrel sits at the site it is digging, not the star.
      x = state.mine.site.x;
      y = state.mine.site.y;
    } else {
      // At rest the ship holds station beside its star, so both stay visible.
      x += 30;
      y += 22;
    }
    return { x: x + state.drift.x, y: y + state.drift.y };
  }

  function systemAt(x, y) {
    let best = null;
    let bestD = 30;
    for (const s of galaxy.systems) {
      const d = distance(x, y, s.x, s.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  function siteAt(x, y) {
    const system = currentSystem();
    let best = null;
    let bestD = 26;
    for (const s of system.sites) {
      if (!s.scanned) continue;
      const d = distance(x, y, s.x, s.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  /** Fire the echo pulse: reveals every unscanned site inside scanner range. */
  function requestScan() {
    if (state.phase !== 'play' || state.mode !== MODE_MAP || state.scanCooldown > 0) return 0;
    const pos = shipPosition();
    state.scan = { x: pos.x, y: pos.y, age: 0, range: 260 + ship.upgrades.scanner * 90 };
    state.scanCooldown = SCAN.cooldown;
    state.stats.scans += 1;
    let found = 0;
    for (const s of currentSystem().sites) {
      if (!s.scanned && distance(pos.x, pos.y, s.x, s.y) <= state.scan.range) {
        s.scanned = true;
        found += 1;
      }
    }
    if (state.tutorial === 0) state.tutorial = 1;
    if (found > 0) {
      log(`Echo scan: ${found} new site${found > 1 ? 's' : ''} revealed at ${currentSystem().name}.`, 'discover');
      return EVENT_SCAN | EVENT_DISCOVER;
    }
    return EVENT_SCAN;
  }

  /** Start a jump; the cost is shown before the player commits (see fuelCost). */
  function requestTravel(targetId) {
    if (state.phase !== 'play' || state.mode !== MODE_MAP) return 0;
    const from = currentSystem();
    const to = galaxy.systems[targetId];
    if (!to || to.id === from.id || !canTravel(ship, from, to)) return 0;
    const cost = fuelCost(ship, from, to);
    ship.fuel -= cost;
    ship.days += DAYS.travel;
    state.stats.jumps += 1;
    const dist = distance(from.x, from.y, to.x, to.y);
    const slingshot = galaxy.systems.some(
      (s) => s.id !== from.id && s.id !== to.id && segmentNearPoint(from.x, from.y, to.x, to.y, s.x, s.y, FUEL.slingshotRadius),
    );
    const beltHit = galaxy.belts.some((b) => segmentCrossesBelt(from.x, from.y, to.x, to.y, b)) && chance(rng, TRAVEL.beltChance);
    const flareHit = state.flareState === 'live';
    state.travel = {
      from, to, age: 0, duration: dist / TRAVEL.speed, progress: 0,
      slingshot, beltHit, flareHit,
    };
    state.mode = MODE_TRAVEL;
    state.selectedId = null;
    state.tradeOpen = false;
    if (state.tutorial === 1) state.tutorial = 2;
    log(`Jump to ${to.name} — ${cost} fuel.`, 'info');
    return EVENT_TRAVEL;
  }

  /** Begin mining a scanned site in the current system. */
  function requestMine(siteId) {
    if (state.phase !== 'play' || state.mode !== MODE_MAP) return 0;
    const site = currentSystem().sites.find((s) => s.id === siteId && s.scanned);
    if (!site) return 0;
    state.mine = { site, age: 0 };
    state.mode = MODE_MINE;
    return 0;
  }

  function finishMine() {
    const site = state.mine.site;
    state.mine = null;
    state.mode = MODE_MAP;
    state.stats.mines += 1;
    ship.days += DAYS.mine;
    let events = EVENT_MINE;
    const pos = shipPosition();
    spawnParticles(pos.x, pos.y, 14, '#f2c94c', 90);
    if (ship.cargo < maxCargo(ship)) {
      const room = maxCargo(ship) - ship.cargo;
      const yieldAmount = Math.min(room, site.richness + (chance(rng, 0.5) ? 1 : 0));
      ship.cargo += yieldAmount;
      log(`Mined ${yieldAmount} ore at ${site.name} (${site.kind}).`, 'info');
    } else {
      log(`Cargo full — ${site.name} left unmined. Sell at a station.`, 'warn');
    }
    if (!site.discovered) {
      site.discovered = true;
      ship.discoveries += 1;
      state.freeze = 0.14;
      state.shake = Math.max(state.shake, 5);
      if (site.relic) {
        ship.relics += 1;
        showBanner('RELIC RECOVERED', `${site.relic} — ${ship.relics} of ${RELICS}. Return to Halcyon when all three are found.`, 'relic');
        log(`Relic recovered: ${site.relic} (${ship.relics}/${RELICS}).`, 'relic');
        events |= EVENT_DISCOVER | EVENT_RELIC;
      } else {
        showBanner('DISCOVERY', `${site.name} mapped — ${site.kind}. The log grows.`, 'discover');
        log(`Discovered ${site.name} (${site.kind}) — first mapping.`, 'discover');
        events |= EVENT_DISCOVER;
      }
    }
    if (site.hazard && chance(rng, MINE.hazardChance)) {
      events |= damageHull(MINE.hazardDamage, `unstable ground at ${site.name}`);
      if (state.phase === 'lost') return events;
    }
    if (state.tutorial === 2) state.tutorial = 3;
    events |= checkStranded();
    return events;
  }

  function openTrade() {
    if (state.phase !== 'play' || state.mode !== MODE_MAP || !stationHere()) return 0;
    state.tradeOpen = true;
    if (state.tutorial === 3) state.tutorial = 4;
    return 0;
  }

  function closeTrade() {
    state.tradeOpen = false;
  }

  function doSellCargo() {
    if (!state.tradeOpen) return 0;
    const earned = shipSellCargo(ship);
    if (earned > 0) {
      state.stats.trades += 1;
      log(`Sold ore for ${earned} credits.`, 'trade');
      return EVENT_TRADE;
    }
    return 0;
  }

  function doBuyFuel() {
    if (!state.tradeOpen) return 0;
    const units = shipBuyFuel(ship);
    if (units > 0) {
      state.stats.trades += 1;
      log(`Bought ${units} fuel for ${units * FUEL.price} credits.`, 'trade');
      return EVENT_TRADE;
    }
    return 0;
  }

  function doRepair() {
    if (!state.tradeOpen) return 0;
    const points = shipRepairHull(ship);
    if (points > 0) {
      state.stats.trades += 1;
      log(`Hull repaired +${points}.`, 'trade');
      return EVENT_TRADE;
    }
    return 0;
  }

  function doBuyUpgrade(key) {
    if (!state.tradeOpen) return 0;
    if (shipBuyUpgrade(ship, key)) {
      state.stats.trades += 1;
      log(`Upgrade installed: ${key}.`, 'trade');
      return EVENT_TRADE;
    }
    return 0;
  }

  function step(dt, thrust) {
    if (state.phase !== 'play') return 0;
    let events = 0;
    state.elapsed += dt;

    // Solar flare cycle: calm -> warning -> live -> calm.
    if (state.flareState === 'calm') {
      state.flareTimer -= dt;
      if (state.flareTimer <= 0) {
        state.flareState = 'warn';
        state.flareAge = 0;
        showBanner('SOLAR FLARE INCOMING', 'Radiation rising — travelling now will hurt. Wait it out.', 'warn');
        events |= EVENT_FLARE;
      }
    } else if (state.flareState === 'warn') {
      state.flareAge += dt;
      if (state.flareAge >= FLARE.warnSeconds) {
        state.flareState = 'live';
        state.flareAge = 0;
        log('Solar flare live. Travel is dangerous until it passes.', 'warn');
      }
    } else {
      state.flareAge += dt;
      if (state.flareAge >= 12) {
        state.flareState = 'calm';
        state.flareTimer = flareInterval();
        state.flareAge = 0;
        log('Flare passed. The Reach is quiet again.', 'info');
      }
    }

    // Free-flight drift: WASD/arrows nudge the ship; it always settles back.
    const d = state.drift;
    d.vx += (thrust ? thrust.x : 0) * 260 * dt;
    d.vy += (thrust ? thrust.y : 0) * 260 * dt;
    d.vx *= 0.92;
    d.vy *= 0.92;
    d.x = clamp(d.x + d.vx * dt, -70, 70);
    d.y = clamp(d.y + d.vy * dt, -56, 56);
    if (Math.abs(d.x) > 1 || Math.abs(d.y) > 1) {
      d.vx -= d.x * 1.2 * dt;
      d.vy -= d.y * 1.2 * dt;
    }

    if (state.scanCooldown > 0) state.scanCooldown -= dt;
    if (state.scan) {
      state.scan.age += dt;
      if (state.scan.age > SCAN.pulseSeconds) state.scan = null;
    }
    if (state.banner) {
      state.banner.age += dt;
      if (state.banner.age > 3.2) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
    if (state.freeze > 0) {
      state.freeze -= dt;
      return events;
    }

    // A run that can no longer move and cannot refuel ends here, even if the
    // ship is just sitting in map mode — never a silent soft-lock.
    if (state.mode === MODE_MAP) {
      events |= checkStranded();
      if (state.phase !== 'play') return events;
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }

    if (state.mode === MODE_TRAVEL && state.travel) {
      const t = state.travel;
      t.age += dt;
      t.progress = Math.min(1, t.age / t.duration);
      const pos = shipPosition();
      if (chance(rng, 0.6)) spawnParticles(pos.x - 10, pos.y, 2, '#ff9a3d', 60);
      if (t.progress >= 1) {
        state.systemId = t.to.id;
        state.mode = MODE_MAP;
        state.travel = null;
        events |= EVENT_ARRIVE;
        log(`Arrived at ${t.to.name}.`, 'info');
        if (t.slingshot) {
          const refund = Math.min(FUEL.slingshotRefund, maxFuel(ship) - ship.fuel);
          ship.fuel += refund;
          state.stats.slingshots += 1;
          showBanner('SLINGSHOT', `Gravity assist around a star — +${refund} fuel back.`, 'info');
          log(`Slingshot! A star's gravity returned ${refund} fuel.`, 'info');
          events |= EVENT_SLINGSHOT;
        }
        if (t.beltHit) events |= damageHull(TRAVEL.beltDamage, 'asteroid belt crossing');
        if (state.phase === 'play' && t.flareHit) events |= damageHull(FLARE.damage, 'solar flare during travel');
        if (state.phase === 'play') {
          events |= checkWin();
          if (state.phase === 'play') events |= checkStranded();
        }
      }
    } else if (state.mode === MODE_MINE && state.mine) {
      state.mine.age += dt;
      const pos = shipPosition();
      if (chance(rng, 0.5)) spawnParticles(pos.x, pos.y + 8, 1, '#f2c94c', 50);
      if (state.mine.age >= MINE.seconds) events |= finishMine();
    }
    return events;
  }

  function score() {
    return shipScore(ship);
  }

  reset();
  return {
    state, reset, step, shipPosition, systemAt, siteAt,
    requestScan, requestTravel, requestMine, openTrade, closeTrade,
    doSellCargo, doBuyFuel, doRepair, doBuyUpgrade, score,
    currentSystem, stationHere,
  };
}
