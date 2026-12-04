// The Kestrel: fuel, hull, cargo, credits and upgrades. Pure numbers — no
// drawing, no browser — so the balance simulator can drive it in Node.

import { CARGO, CREDITS, FUEL, HULL, SCORE, UPGRADES } from './config.js';
import { distance } from './galaxy.js';

/** A fresh ship at the start of a run. */
export function createShip() {
  return {
    fuel: FUEL.start,
    hull: HULL.start,
    cargo: CARGO.start,
    credits: CREDITS.start,
    days: 0,
    discoveries: 0,
    relics: 0,
    upgrades: { tank: 0, scanner: 0, engine: 0, cargo: 0 },
  };
}

export function maxFuel(ship) {
  return FUEL.max + ship.upgrades.tank * 25;
}

export function maxCargo(ship) {
  return CARGO.max + ship.upgrades.cargo * 10;
}

export function scanRange(ship) {
  return 260 + ship.upgrades.scanner * 90;
}

/** Fuel a jump between two systems costs, shown to the player BEFORE travelling. */
export function fuelCost(ship, from, to) {
  const raw = Math.ceil(distance(from.x, from.y, to.x, to.y) * FUEL.perPixel) - ship.upgrades.engine;
  return Math.max(FUEL.minCost, raw);
}

/** Can the ship afford this jump right now? */
export function canTravel(ship, from, to) {
  return ship.fuel >= fuelCost(ship, from, to);
}

/**
 * How safe this jump is: 'ok' (fuel to spare), 'low' (lands with under 12
 * fuel — the reserve a careful pilot keeps), or 'cannot' (unaffordable).
 * The preview line turns amber on 'low' so the risk is visible pre-commit.
 */
export function travelWarning(ship, from, to) {
  const cost = fuelCost(ship, from, to);
  if (ship.fuel < cost) return 'cannot';
  if (ship.fuel - cost < 12) return 'low';
  return 'ok';
}

/** Price of one upgrade level, or null when it is already maxed. */
export function upgradePrice(ship, key) {
  const def = UPGRADES[key];
  if (!def || ship.upgrades[key] >= def.max) return null;
  return def.cost * (ship.upgrades[key] + 1);
}

/** Buy one upgrade level; returns true when the purchase went through. */
export function buyUpgrade(ship, key) {
  const price = upgradePrice(ship, key);
  if (price === null || ship.credits < price) return false;
  ship.credits -= price;
  ship.upgrades[key] += 1;
  return true;
}

/** Sell every unit of ore in the hold; returns the credits earned. */
export function sellCargo(ship) {
  const earned = ship.cargo * CARGO.orePrice;
  ship.cargo = 0;
  ship.credits += earned;
  return earned;
}

/** Buy as much fuel as the credits allow, up to the tank; returns units bought. */
export function buyFuel(ship) {
  const room = maxFuel(ship) - ship.fuel;
  const afford = Math.floor(ship.credits / FUEL.price);
  const units = Math.min(room, afford);
  if (units <= 0) return 0;
  ship.fuel += units;
  ship.credits -= units * FUEL.price;
  return units;
}

/** Repair hull as far as the credits allow; returns points restored. */
export function repairHull(ship) {
  const missing = HULL.max - ship.hull;
  const afford = Math.floor(ship.credits / HULL.price);
  const points = Math.min(missing, afford);
  if (points <= 0) return 0;
  ship.hull += points;
  ship.credits -= points * HULL.price;
  return points;
}

/** The run's score: credits, relics and discoveries minus the days spent. */
export function score(ship) {
  return ship.credits + SCORE.perRelic * ship.relics + SCORE.perDiscovery * ship.discoveries + SCORE.perDay * ship.days;
}
