// Physics: one kick, from the penalty spot to the goal line, and the keeper's
// dive to meet it. Everything is a pure function of the kick plan plus the
// elapsed flight time, so a screenshot can freeze the ball mid-flight.

import { GOAL, SHOOTOUT, SPOT } from './config.js';
import { aimError } from './random.js';

// A kick plan: where the shooter aimed, how hard, how much curve, and the
// error the shooter's nerve and the keeper's pressure put on it.
export function planKick(rng, kicker, aim, power, curve) {
  const nerve = Math.max(0.35, kicker.nerve - 0.25 * (1 - power));
  const spread = (1 - kicker.placement) * 90 + (1 - nerve) * 46;
  const tx = aim.x + aimError(rng, spread);
  const ty = aim.y + aimError(rng, spread * 0.7);
  return {
    from: { ...SPOT },
    to: { x: tx, y: ty },
    power: Math.min(1, Math.max(0.25, power)),
    curve: Math.max(-1, Math.min(1, curve)),
    flight: SHOOTOUT.kickFlight * (1.25 - 0.5 * power),
    t: 0,
  };
}

// Ball position at flight time t (0..1). The ball rises on an arc and bends
// sideways with the curve, then drops toward the goal line.
export function ballAt(kick, t) {
  const tt = Math.max(0, Math.min(1, t));
  const x = kick.from.x + (kick.to.x - kick.from.x) * tt
    + Math.sin(Math.PI * tt) * kick.curve * 70;
  const y = kick.from.y + (kick.to.y - kick.from.y) * tt
    - Math.sin(Math.PI * tt) * (26 + kick.power * 46);
  const scale = 1 + Math.sin(Math.PI * tt) * 0.55;
  return { x, y, scale, done: tt >= 1 };
}

// The AI keeper reads the shot late: it commits to a dive point after its
// reaction delay, with an error that grows when the shot is well placed.
export function planKeeperDive(rng, kick, keeperSkill) {
  const delay = SHOOTOUT.keeperReactMin
    + rng() * (SHOOTOUT.keeperReactMax - SHOOTOUT.keeperReactMin);
  // The keeper guesses the corner: even a good keeper is often a step off.
  const err = aimError(rng, (1 - keeperSkill) * 240 + 55);
  const errY = aimError(rng, 44);
  return {
    delay,
    target: {
      x: Math.max(GOAL.left - 30, Math.min(GOAL.right + 30, kick.to.x + err)),
      y: Math.max(GOAL.bar - 10, Math.min(GOAL.line, kick.to.y + errY)),
    },
  };
}

// Keeper position while diving: waits out the reaction delay, then travels
// toward the dive point at dive speed. startX/startY is where the keeper stood.
export function keeperAt(dive, startX, startY, t) {
  if (t < dive.delay) return { x: startX, y: startY, diving: false };
  const dt = t - dive.delay;
  const dx = dive.target.x - startX;
  const dy = dive.target.y - startY;
  const dist = Math.hypot(dx, dy);
  const travel = Math.min(dist, dt * SHOOTOUT.diveSpeed);
  const k = dist === 0 ? 0 : travel / dist;
  return {
    x: startX + dx * k,
    y: startY + dy * k,
    diving: travel < dist,
    arrived: travel >= dist,
  };
}

// Decide the kick once the ball reaches the line. Returns one of:
// 'goal' | 'saved' | 'miss' | 'post'. Keeper position is the keeper's glove
// point at the moment the ball arrives.
export function resolveKick(kick, keeperPos) {
  const { x, y } = kick.to;
  const offTarget = x < GOAL.left - 6 || x > GOAL.right + 6 || y < GOAL.bar - 6;
  if (offTarget) {
    const nearPost = Math.abs(x - GOAL.left) < 26 || Math.abs(x - GOAL.right) < 26;
    if (nearPost && y >= GOAL.bar - 6 && y <= GOAL.line) return 'post';
    return 'miss';
  }
  const d = Math.hypot(keeperPos.x - x, keeperPos.y - y);
  if (d <= SHOOTOUT.keeperReach) return 'saved';
  return 'goal';
}
