// State: the shootout itself — who kicks, who keeps, the score, the clock,
// and the phase machine that walks a kick from aim to banner to next kick.
// Garuda shoots first in every round; the player kicks for Garuda and keeps
// the goal when Komodo shoots. Five rounds each, then sudden death.

import { GOAL, SHOOTOUT, SPOT, TEAMS } from './config.js';
import { aimError, mulberry32, pick } from './random.js';
import { ballAt, keeperAt, planKeeperDive, planKick, resolveKick } from './physics.js';
import { sfx } from './audio.js';

export const PHASE = {
  MENU: 'menu', AIM: 'aim', FLIGHT: 'flight', BANNER: 'banner',
  KEEPER: 'keeper', AI_FLIGHT: 'aiFlight', FULLTIME: 'fulltime',
};

export function createState(seed = 20261208) {
  const rng = mulberry32(seed);
  const s = {
    rng,
    phase: PHASE.MENU,
    scores: { GAR: 0, KOM: 0 },
    kicks: { GAR: 0, KOM: 0 },       // kicks taken per team
    round: 1,
    suddenDeath: false,
    shooterTeam: 'GAR',
    kickerIndex: 0,
    kicker: TEAMS.GAR.kickers[0],
    keeper: { x: 640, y: 252, startX: 640, startY: 252 },
    kick: null,                      // active kick plan
    keeperDive: null,
    ball: { ...SPOT },
    ballScale: 1,
    flightT: 0,
    shotClock: SHOOTOUT.shotClock,
    elapsed: 0,                      // match clock, seconds
    composure: 1,
    banner: null,                    // {text, sub, kind, t}
    bannerT: 0,
    log: [],                         // [{team, kicker, result}]
    winner: null,
    crowdExcite: 0,                  // 0..1, decays; crowd bounces with it
    confetti: [],
    aim: { x: 640, y: 200 },         // reticle while aiming
    dragPower: 0,
    dragCurve: 0,
    frozen: false,                   // screenshot mode: no updates
    message: '',
  };
  return s;
}

function other(team) { return team === 'GAR' ? 'KOM' : 'GAR'; }

function burstConfetti(s, x, y, n = 90) {
  for (let i = 0; i < n; i++) {
    s.confetti.push({
      x, y,
      vx: (s.rng() - 0.5) * 420,
      vy: -120 - s.rng() * 260,
      size: 3 + s.rng() * 5,
      color: pick(s.rng, ['#f6c453', '#d21f2b', '#0e7c7b', '#ffffff', '#ffd94d']),
      rot: s.rng() * Math.PI * 2,
      vr: (s.rng() - 0.5) * 12,
      life: 1.4 + s.rng() * 0.8,
    });
  }
}

function showBanner(s, text, sub, kind) {
  s.banner = { text, sub, kind };
  s.bannerT = 0;
  s.phase = PHASE.BANNER;
  if (kind === 'goal') { sfx.cheer(); s.crowdExcite = 1; burstConfetti(s, 640, 220); }
  else if (kind === 'saved') { sfx.save(); s.crowdExcite = 0.45; }
  else if (kind === 'post') { sfx.post(); s.crowdExcite = 0.3; }
  else { sfx.groan(); s.crowdExcite = 0.2; }
}

function recordKick(s, result) {
  s.log.push({ team: s.shooterTeam, kicker: s.kicker.name, result });
  s.kicks[s.shooterTeam]++;
  if (result === 'goal') s.scores[s.shooterTeam]++;
}

// Is the shootout over? Regulation ends early when a team cannot catch up;
// sudden death ends the round a team leads after both have kicked.
function shootoutOver(s) {
  const g = s.scores.GAR, k = s.scores.KOM;
  const rg = SHOOTOUT.rounds - s.kicks.GAR, rk = SHOOTOUT.rounds - s.kicks.KOM;
  if (!s.suddenDeath) {
    if (s.kicks.GAR >= SHOOTOUT.rounds && s.kicks.KOM >= SHOOTOUT.rounds) return g !== k;
    if (g > k + rk) return true;
    if (k > g + rg) return true;
    return false;
  }
  if (s.kicks.GAR === s.kicks.KOM && s.kicks.GAR > SHOOTOUT.rounds) return g !== k;
  return false;
}

function nextKick(s) {
  if (shootoutOver(s)) {
    s.winner = s.scores.GAR > s.scores.KOM ? 'GAR' : 'KOM';
    s.phase = PHASE.FULLTIME;
    sfx.whistle(true);
    return;
  }
  // Next shooter: alternate; a new round starts when Garuda kicks again.
  s.shooterTeam = other(s.shooterTeam);
  if (s.shooterTeam === 'GAR') {
    s.round++;
    if (s.round > SHOOTOUT.rounds && !s.suddenDeath) {
      s.suddenDeath = true;
      s.round = SHOOTOUT.rounds + 1;
    }
  }
  const team = TEAMS[s.shooterTeam];
  s.kickerIndex = Math.min(s.kicks[s.shooterTeam], team.kickers.length - 1);
  s.kicker = team.kickers[s.kickerIndex];
  s.shotClock = SHOOTOUT.shotClock;
  s.composure = 1;
  s.kick = null;
  s.keeperDive = null;
  s.keeper.x = 640; s.keeper.y = 252;
  s.keeper.startX = 640; s.keeper.startY = 252;
  s.ball = { ...SPOT };
  s.ballScale = 1;
  s.phase = s.shooterTeam === 'GAR' ? PHASE.AIM : PHASE.KEEPER;
}

export function startShootout(s) {
  s.phase = PHASE.AIM;
  s.shooterTeam = 'GAR';
  s.kicker = TEAMS.GAR.kickers[0];
  s.shotClock = SHOOTOUT.shotClock;
  s.elapsed = 0;
  sfx.whistle();
}

function aiAimPoint(s, kicker) {
  // AI kickers favour the corners, hardest for a keeper to reach.
  const corners = [
    { x: GOAL.left + 26, y: GOAL.bar + 24 },
    { x: GOAL.right - 26, y: GOAL.bar + 24 },
    { x: GOAL.left + 40, y: GOAL.line - 30 },
    { x: GOAL.right - 40, y: GOAL.line - 30 },
    { x: 640, y: GOAL.bar + 60 },
  ];
  const weights = [0.26, 0.26, 0.2, 0.2, 0.08];
  let r = s.rng();
  let i = 0;
  while (r > weights[i] && i < weights.length - 1) { r -= weights[i]; i++; }
  const c = corners[i];
  return {
    x: c.x + aimError(s.rng, (1 - kicker.placement) * 60),
    y: c.y + aimError(s.rng, (1 - kicker.placement) * 40),
  };
}

function playerShoot(s, input) {
  const power = 0.45 + s.dragPower * 0.55;
  const effKicker = { ...s.kicker, nerve: Math.max(0.3, s.kicker.nerve * s.composure) };
  s.kick = planKick(s.rng, effKicker, s.aim, power, s.dragCurve);
  s.flightT = 0;
  s.keeperDive = planKeeperDive(s.rng, s.kick, 0.72);
  s.phase = PHASE.FLIGHT;
  sfx.kick(power);
}

function aiShoot(s) {
  const aim = aiAimPoint(s, s.kicker);
  s.kick = planKick(s.rng, s.kicker, aim, 0.6 + s.rng() * 0.4, (s.rng() - 0.5) * 0.8);
  s.flightT = 0;
  s.phase = PHASE.AI_FLIGHT;
  sfx.kick(0.8);
}

function finishFlight(s) {
  const kPos = s.keeperDive
    ? keeperAt(s.keeperDive, s.keeper.startX, s.keeper.startY, s.kick.flight)
    : { x: s.keeper.x, y: s.keeper.y };
  const result = resolveKick(s.kick, kPos);
  recordKick(s, result);
  const name = s.kicker.name;
  if (result === 'goal') showBanner(s, 'GOAL!', `${name} finds the corner — ${s.scores.GAR}–${s.scores.KOM}`, 'goal');
  else if (result === 'saved') showBanner(s, 'SAVED!', `${TEAMS[other(s.shooterTeam)].keeper} reads it — ${s.scores.GAR}–${s.scores.KOM}`, 'saved');
  else if (result === 'post') showBanner(s, 'OFF THE POST!', `${name} rattles the woodwork`, 'post');
  else showBanner(s, 'OFF TARGET!', `${name} blazes it wide`, 'miss');
}

export function update(s, dt, input) {
  if (s.frozen) return;
  s.crowdExcite = Math.max(0, s.crowdExcite - dt * 0.35);
  for (const c of s.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 520 * dt; c.rot += c.vr * dt; c.life -= dt;
  }
  s.confetti = s.confetti.filter((c) => c.life > 0 && c.y < 490);

  switch (s.phase) {
    case PHASE.MENU:
      if (input.clicked) { startShootout(s); }
      break;

    case PHASE.AIM: {
      s.elapsed += dt;
      s.shotClock -= dt;
      s.composure = Math.max(0.3, s.shotClock / SHOOTOUT.shotClock);
      // Reticle follows the mouse, clamped inside the goal mouth.
      s.aim.x = Math.max(GOAL.left + 8, Math.min(GOAL.right - 8, input.mx));
      s.aim.y = Math.max(GOAL.bar + 8, Math.min(GOAL.line - 4, input.my));
      if (input.dragNow) {
        const dx = input.dragNow.x - SPOT.x;
        const dy = input.dragNow.y - SPOT.y;
        s.dragPower = Math.min(1, Math.hypot(dx, dy) / 260);
        s.dragCurve = Math.max(-1, Math.min(1, dx / 200));
      } else { s.dragPower = 0; s.dragCurve = 0; }
      if (input.dragEnd) { playerShoot(s, input); break; }
      if (s.shotClock <= 0) {
        // Out of time: a rushed, nervous kick at the middle of the goal.
        s.aim = { x: 640 + aimError(s.rng, 120), y: GOAL.bar + 90 };
        s.dragPower = 0.3;
        playerShoot(s, input);
      }
      break;
    }

    case PHASE.FLIGHT: {
      s.elapsed += dt;
      s.flightT += dt / s.kick.flight;
      const b = ballAt(s.kick, s.flightT);
      s.ball = b; s.ballScale = b.scale;
      const kp = keeperAt(s.keeperDive, s.keeper.startX, s.keeper.startY, s.flightT * s.kick.flight);
      s.keeper.x = kp.x; s.keeper.y = kp.y;
      if (b.done) finishFlight(s);
      break;
    }

    case PHASE.KEEPER: {
      s.elapsed += dt;
      s.shotClock -= dt;
      // The keeper shuffles along the line with the mouse; click or an arrow
      // key dives. The AI shooter waits for the dive, then strikes.
      s.keeper.x = Math.max(GOAL.left + 20, Math.min(GOAL.right - 20, input.mx));
      s.keeper.y = 252;
      if (input.clicked || input.diveKey !== 0) {
        const dir = input.diveKey !== 0 ? input.diveKey : (input.mx < 640 ? -1 : 1);
        s.keeperDive = {
          delay: 0,
          target: {
            x: Math.max(GOAL.left - 10, Math.min(GOAL.right + 10, s.keeper.x + dir * 210)),
            y: GOAL.bar + 60 + s.rng() * 90,
          },
        };
        s.keeper.startX = s.keeper.x; s.keeper.startY = s.keeper.y;
        aiShoot(s);
      } else if (s.shotClock <= 0) {
        aiShoot(s);
      }
      break;
    }

    case PHASE.AI_FLIGHT: {
      s.elapsed += dt;
      s.flightT += dt / s.kick.flight;
      const b = ballAt(s.kick, s.flightT);
      s.ball = b; s.ballScale = b.scale;
      if (s.keeperDive) {
        const kp = keeperAt(s.keeperDive, s.keeper.startX, s.keeper.startY, s.flightT * s.kick.flight);
        s.keeper.x = kp.x; s.keeper.y = kp.y;
      }
      if (b.done) finishFlight(s);
      break;
    }

    case PHASE.BANNER:
      s.bannerT += dt;
      if (s.bannerT > 1.5) nextKick(s);
      break;

    case PHASE.FULLTIME:
      if (input.clicked) {
        // Restart a fresh shootout.
        const fresh = createState((s.rng() * 1e9) | 0);
        Object.assign(s, fresh);
        startShootout(s);
      }
      break;
    default:
      break;
  }
}

export function kickLabel(s) {
  if (s.suddenDeath) return `${SHOOTOUT.suddenDeathLabel} · KICK ${s.kicks.GAR + s.kicks.KOM + 1}`;
  return `ROUND ${Math.min(s.round, SHOOTOUT.rounds)}/${SHOOTOUT.rounds}`;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
