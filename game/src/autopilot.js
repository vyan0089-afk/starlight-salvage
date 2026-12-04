// The balance bot: a greedy pilot that plays by the same rules as a human
// (scan, travel, mine, trade) through the world's own request* methods, so
// its win rate is the game's win rate, not a guess. Shots and the balance
// simulator both drive it. Nothing here touches the DOM.

import { FUEL, HULL, STEP } from './config.js';
import { canTravel, fuelCost, maxCargo, upgradePrice } from './ship.js';

/** The nearest system the ship can reach that still holds something to do. */
function pickTarget(world) {
  const st = world.state;
  const ship = st.ship;
  const here = world.currentSystem();
  const candidates = [];
  for (const s of st.galaxy.systems) {
    if (s.id === here.id) continue;
    const cost = fuelCost(ship, here, s);
    if (!canTravel(ship, here, s)) continue;
    const unscanned = s.sites.filter((site) => !site.scanned).length;
    const undiscovered = s.sites.filter((site) => site.scanned && !site.discovered).length;
    const hasRelic = s.sites.some((site) => site.relic && !site.discovered);
    const hasStation = s.sites.some((site) => site.kind === 'station');
    let value = 0;
    if (hasRelic) value += 100;
    value += undiscovered * 20;
    value += unscanned * 12;
    if (hasStation && (ship.fuel < 55 || ship.cargo > 0)) value += 30;
    if (s.isHome && ship.relics >= 3) value += 1000;
    // A cheap jump to a rich system beats a dear one: value per fuel spent.
    candidates.push({ system: s, cost, value, ratio: value / Math.max(1, cost) });
  }
  candidates.sort((a, b) => b.ratio - a.ratio || a.cost - b.cost);
  return candidates.length > 0 ? candidates[0] : null;
}

/** Cheapest affordable jump to a station, else the cheapest affordable jump. */
function pickEscape(world) {
  const st = world.state;
  const ship = st.ship;
  const here = world.currentSystem();
  const affordable = st.galaxy.systems
    .filter((s) => s.id !== here.id && canTravel(ship, here, s))
    .map((s) => ({
      system: s,
      cost: fuelCost(ship, here, s),
      hasStation: s.sites.some((site) => site.kind === 'station'),
    }))
    .sort((a, b) => Number(b.hasStation) - Number(a.hasStation) || a.cost - b.cost);
  return affordable.length > 0 ? affordable[0] : null;
}

/** Anything worth doing at a station right now? The thresholds must match
 * the trade branch's own action conditions exactly (sell / fuel < 85 /
 * hull < 90 / upgrades above 220 credits): a wider test reopens trade
 * every step while the branch itself can do nothing, which strands the
 * pilot in an open-close cycle that never moves. */
function tradeUseful(world) {
  const ship = world.state.ship;
  if (ship.cargo > 0) return true;
  if (ship.fuel < 85 && ship.credits >= FUEL.price) return true;
  if (ship.hull < 90 && ship.credits >= HULL.price) return true;
  if (ship.credits > 220) {
    return ['tank', 'scanner', 'engine', 'cargo'].some((key) => {
      const price = upgradePrice(ship, key);
      return price !== null && ship.credits >= price;
    });
  }
  return false;
}

/**
 * One greedy decision. Called every fixed step; most steps it does nothing
 * (travel and mining take time). Returns a short label of what it did.
 */
export function pilotAction(world) {
  const st = world.state;
  const ship = st.ship;
  if (st.phase !== 'play') return 'done';
  if (st.mode === 'travel' || st.mode === 'mine') return 'wait';

  // At a station with the trade panel open: sell, refuel, repair, upgrade.
  if (st.tradeOpen) {
    if (!tradeUseful(world)) {
      world.closeTrade();
      return 'close-trade';
    }
    if (ship.cargo > 0) {
      world.doSellCargo();
      return 'sell';
    }
    if (ship.fuel < 85) {
      const before = ship.fuel;
      world.doBuyFuel();
      if (ship.fuel > before) return 'fuel';
    }
    if (ship.hull < 90) {
      const before = ship.hull;
      world.doRepair();
      if (ship.hull > before) return 'repair';
    }
    for (const key of ['tank', 'scanner', 'engine', 'cargo']) {
      if (ship.credits > 220) {
        const before = ship.credits;
        world.doBuyUpgrade(key);
        if (ship.credits < before) return `upgrade-${key}`;
      }
    }
    world.closeTrade();
    return 'close-trade';
  }

  const here = world.currentSystem();
  const sites = here.sites;

  // Step 1: scan what is here before doing anything else.
  if (sites.some((s) => !s.scanned) && st.scanCooldown <= 0) {
    world.requestScan();
    return 'scan';
  }

  // Step 2: mine a revealed, undiscovered site while the hold has room.
  if (ship.cargo < maxCargo(ship)) {
    const site = sites.find((s) => s.scanned && !s.discovered);
    if (site) {
      world.requestMine(site.id);
      return 'mine';
    }
  }

  // Step 3: at a station, open trade when there is anything useful to do.
  if (world.stationHere() && tradeUseful(world)) {
    world.openTrade();
    return 'trade';
  }

  // Step 4: jump somewhere worth going, keeping a fuel reserve — and only
  // to a system the ship can leave again (or home, with all relics aboard).
  // A jump into a dead end with no fuel left is how runs strand.
  const target = pickTarget(world);
  if (target) {
    const remaining = ship.fuel - target.cost;
    const hasStation = target.system.sites.some((s) => s.kind === 'station');
    const wayOut = hasStation
      || st.galaxy.systems.some((s) => s.id !== target.system.id && fuelCost(ship, target.system, s) <= remaining);
    const goingHome = target.system.isHome && ship.relics >= 3;
    if ((remaining >= 12 && (wayOut || goingHome)) || (world.stationHere() && remaining >= 0 && wayOut)) {
      world.requestTravel(target.system.id);
      return 'travel';
    }
    // No safe jump, but idling strands the run for sure: take the cheapest
    // affordable jump to a station if one exists, else the best-value one.
    // A risky jump at least keeps the run moving; the stranded check ends
    // it honestly if it truly is a dead end.
    const escape = pickEscape(world);
    if (escape) {
      world.requestTravel(escape.system.id);
      return 'travel-risky';
    }
  }

  // Nothing worth doing here and no affordable jump: if a station is here
  // and trade can still help, trade anyway (fuel is the only way out);
  // otherwise the run is stuck.
  if (world.stationHere() && tradeUseful(world)) {
    world.openTrade();
    return 'trade';
  }
  return 'stuck';
}

/**
 * Play a whole run headlessly: fixed steps, the greedy pilot deciding each
 * one. Returns the outcome with the numbers the balance report needs.
 */
export function simulate(world, maxSeconds) {
  const limit = Math.floor(maxSeconds / STEP);
  let steps = 0;
  let lastAction = 'wait';
  while (world.state.phase === 'play' && steps < limit) {
    lastAction = pilotAction(world);
    world.step(STEP, { x: 0, y: 0 });
    steps += 1;
  }
  const ship = world.state.ship;
  return {
    won: world.state.phase === 'won',
    lost: world.state.phase === 'lost',
    reason: world.state.loseReason,
    days: ship.days,
    score: world.score(),
    discoveries: ship.discoveries,
    relics: ship.relics,
    credits: ship.credits,
    fuel: ship.fuel,
    hull: ship.hull,
    jumps: world.state.stats.jumps,
    slingshots: world.state.stats.slingshots,
    scans: world.state.stats.scans,
    mines: world.state.stats.mines,
    steps,
    lastAction,
  };
}

/** A careless pilot: jumps to random affordable systems and never mines or trades. */
export function simulateIdle(world, maxSeconds, random) {
  const limit = Math.floor(maxSeconds / STEP);
  let steps = 0;
  while (world.state.phase === 'play' && steps < limit) {
    const st = world.state;
    if (st.mode === 'map' && st.phase === 'play') {
      const here = world.currentSystem();
      const affordable = st.galaxy.systems.filter((s) => s.id !== here.id && canTravel(st.ship, here, s));
      if (affordable.length > 0) {
        const pick = affordable[Math.floor(random() * affordable.length)];
        world.requestTravel(pick.id);
      }
    }
    world.step(STEP, { x: 0, y: 0 });
    steps += 1;
  }
  return {
    won: world.state.phase === 'won',
    lost: world.state.phase === 'lost',
    reason: world.state.loseReason,
    days: world.state.ship.days,
    steps,
  };
}
