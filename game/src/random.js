// A small seeded random generator (mulberry32) so a screenshot seed always
// replays the same weather, pests and wildflowers, and so the game can be
// tested without depending on Math.random.

/** Build a generator from a 32-bit seed; every call returns [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` with the seeded generator. */
export function pickOne(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** Roll `random` against a chance in [0, 1]: true about that often. */
export function chance(random, probability) {
  return random() < probability;
}

/** An integer from `min` to `max` inclusive, from the seeded generator. */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
