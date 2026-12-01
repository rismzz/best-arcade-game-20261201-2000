// Seeded RNG (mulberry32) so staged screenshot scenes are deterministic
// and a run can be replayed from its seed. One function, no dependencies.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element of an array with a seeded random function.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Random float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
