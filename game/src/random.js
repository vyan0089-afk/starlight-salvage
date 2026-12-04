// Seeded randomness (mulberry32) so the same seed always builds the same Reach.
// Nothing here touches the DOM, so the balance simulator can import it in Node.

/** A small, fast seeded PRNG returning floats in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Float in [min, max) from a seeded random. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Integer in [min, max] from a seeded random. */
export function int(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of an array, picked by a seeded random. */
export function pick(random, array) {
  return array[Math.floor(random() * array.length)];
}

/** True with the given probability (0..1), decided by a seeded random. */
export function chance(random, probability) {
  return random() < probability;
}

/** Fisher-Yates shuffle driven by a seeded random; returns a new array. */
export function shuffle(random, array) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
