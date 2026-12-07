// Shots: deterministic scenes for the screenshots, driven by ?shot=.
// Each one sets the state to a fixed, readable moment and freezes time, so
// the same URL always renders the same pixels. The cover is the aim scene:
// kicker ready, keeper set, both goals, both teams, ball, scoreboard, clock.
//
//   ?shot=cover  — aim, Garuda 1–0 up, round 3, 8s on the shot clock
//   ?shot=action — ball mid-flight, keeper diving for the corner
//   ?shot=goal   — ball in the net, confetti, GOAL! banner, crowd up
//   ?shot=end    — full-time card, Garuda win 4–3

import { GOAL, SPOT } from './config.js';
import { PHASE } from './state.js';
import { ballAt, planKick } from './physics.js';

function base(s, scores, round) {
  s.phase = PHASE.AIM;
  s.scores = { ...scores };
  s.kicks = { GAR: round - 1, KOM: round - 1 };
  s.round = round;
  s.shooterTeam = 'GAR';
  s.kicker = { name: 'Dimas Anggara', placement: 0.9, power: 0.74, nerve: 0.92 };
  s.shotClock = 8;
  s.elapsed = 74;
  s.composure = 0.8;
  s.ball = { ...SPOT };
  s.ballScale = 1;
  s.keeper.x = 640; s.keeper.y = 252;
  s.keeper.startX = 640; s.keeper.startY = 252;
  s.aim = { x: GOAL.left + 40, y: GOAL.bar + 30 };
  s.frozen = true;
}

export function applyShot(s, params) {
  const shot = params.get('shot') || 'cover';

  if (shot === 'cover') {
    base(s, { GAR: 1, KOM: 0 }, 3);
    s.dragPower = 0.55;
    s.dragCurve = 0.3;
    return;
  }

  if (shot === 'action') {
    base(s, { GAR: 1, KOM: 1 }, 4);
    s.kick = planKick(s.rng, s.kicker, { x: GOAL.right - 34, y: GOAL.bar + 26 }, 0.9, 0.4);
    s.kick.flight = 0.62;
    s.flightT = 0.62;
    const b = ballAt(s.kick, 0.62);
    s.ball = b; s.ballScale = b.scale;
    s.phase = PHASE.FLIGHT;
    s.keeperDive = {
      delay: 0.14,
      target: { x: GOAL.right - 60, y: GOAL.bar + 70 },
    };
    // Keeper mid-dive toward the corner.
    const dt = 0.62 * 0.62 - 0.14;
    const travel = Math.min(1, (dt * 1200) / 320);
    s.keeper.x = 640 + (GOAL.right - 60 - 640) * travel;
    s.keeper.y = 252 + (GOAL.bar + 70 - 252) * travel;
    return;
  }

  if (shot === 'goal') {
    base(s, { GAR: 2, KOM: 1 }, 4);
    s.ball = { x: GOAL.right - 30, y: GOAL.bar + 34 };
    s.ballScale = 1.2;
    s.phase = PHASE.BANNER;
    s.banner = {
      text: 'GOAL!',
      sub: 'Dimas Anggara finds the corner — 2–1',
      kind: 'goal',
    };
    s.bannerT = 0.3;
    s.crowdExcite = 1;
    // Fixed confetti burst.
    const cols = ['#f6c453', '#d21f2b', '#0e7c7b', '#ffffff', '#ffd94d'];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      s.confetti.push({
        x: 640 + Math.cos(a) * (60 + (i % 5) * 42),
        y: 210 + Math.sin(a) * (30 + (i % 7) * 18),
        vx: 0, vy: 0, size: 3 + (i % 5), color: cols[i % 5],
        rot: a, vr: 0, life: 1.5,
      });
    }
    return;
  }

  if (shot === 'end') {
    base(s, { GAR: 4, KOM: 3 }, 5);
    s.phase = PHASE.FULLTIME;
    s.winner = 'GAR';
    s.elapsed = 186;
    s.log = [
      { team: 'GAR', kicker: 'Bima Prasetyo', result: 'goal' },
      { team: 'KOM', kicker: 'I Made Suarta', result: 'goal' },
      { team: 'GAR', kicker: 'Raka Wijaya', result: 'saved' },
      { team: 'KOM', kicker: 'Putu Wirawan', result: 'goal' },
      { team: 'GAR', kicker: 'Dimas Anggara', result: 'goal' },
      { team: 'KOM', kicker: 'Kadek Arya', result: 'saved' },
      { team: 'GAR', kicker: 'Fajar Nugroho', result: 'goal' },
      { team: 'KOM', kicker: 'Nyoman Darma', result: 'goal' },
      { team: 'GAR', kicker: 'Agus Santoso', result: 'goal' },
      { team: 'KOM', kicker: 'Gede Mahendra', result: 'miss' },
    ];
    return;
  }

  // Unknown ?shot=: the aim scene, same as the cover.
  base(s, { GAR: 0, KOM: 0 }, 1);
}
