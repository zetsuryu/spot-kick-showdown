// Seeded random numbers: one tiny generator, used everywhere the game needs
// luck, so a screenshot seed replays the same crowd, the same AI picks.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Bell-ish error: sums three rolls so misses cluster near the aim point.
export function aimError(rng, spread) {
  return (rng() + rng() + rng() - 1.5) * spread;
}
