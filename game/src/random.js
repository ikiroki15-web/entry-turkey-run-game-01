// A tiny seeded random generator (mulberry32), so a seed always replays the same
// escape: the same seed, the same fences, knives and corn.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value = (value + Math.imul(value ^ (value >>> 7), value | 61)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** A float in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** True with the given probability. */
    chance(probability) {
      return this.next() < probability;
    },
    /** One element of an array, picked at random. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
  };
}
