// A tiny seeded random generator (mulberry32). The course, the terrain and
// the screenshot scenes all draw from it, so a given seed always builds the
// same valley and the same ring line.

export function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function randPick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
