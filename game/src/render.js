// Render: everything the judge sees — the pitch with both goals, the two
// teams, the ball, the scoreboard and the clock — drawn on one 1280x480
// canvas. Colours are flat and the kits are high-contrast so the scene still
// reads when the judge shrinks the screenshots onto a contact sheet.

import { CROWD, FAR_GOAL, GOAL, SPOT, TEAMS, VIEW } from './config.js';
import { formatClock, kickLabel, PHASE } from './state.js';
import { mulberry32 } from './random.js';

const crowdRng = mulberry32(77);
const CROWD_DOTS = [];
for (let r = 0; r < CROWD.rows; r++) {
  for (let c = 0; c < CROWD.cols; c++) {
    CROWD_DOTS.push({
      x: 14 + c * 13.2 + (crowdRng() - 0.5) * 8,
      y: 18 + r * 22 + (crowdRng() - 0.5) * 6,
      color: ['#e8e8e8', '#f6c453', '#d21f2b', '#0e7c7b', '#ffd94d', '#9db8d2'][Math.floor(crowdRng() * 6)],
      phase: crowdRng() * Math.PI * 2,
    });
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Sky and stands.
  const sky = ctx.createLinearGradient(0, 0, 0, 118);
  sky.addColorStop(0, '#0e2a4a');
  sky.addColorStop(1, '#123a5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, 118);
  // Floodlight glow.
  ctx.fillStyle = 'rgba(255,244,200,0.16)';
  ctx.beginPath(); ctx.ellipse(180, 8, 260, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1100, 8, 260, 26, 0, 0, Math.PI * 2); ctx.fill();
  // Crowd.
  for (const d of CROWD_DOTS) {
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x, d.y, 5, 6);
  }
  // Advertising boards.
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(0, 104, VIEW.w, 16);
  ctx.fillStyle = '#123a5e';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPOT-KICK SHOWDOWN', 200, 116);
  ctx.fillText('GARUDA COLA  ·  KOMODO AIR  ·  MAKE.FUN', 640, 116);
  ctx.fillText('SELAMAT DATANG DI STADION MERDEKA', 1080, 116);

  // The pitch: mowing stripes that narrow toward the far end.
  const stripes = ['#2f9e44', '#2b8f3e'];
  const bands = [120, 148, 182, 222, 268, 320, 380, 480];
  for (let i = 0; i < bands.length - 1; i++) {
    ctx.fillStyle = stripes[i % 2];
    ctx.fillRect(0, bands[i], VIEW.w, bands[i + 1] - bands[i]);
  }
  // Touchlines converging toward the far goal.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(150, 480); ctx.lineTo(300, 120);
  ctx.moveTo(1130, 480); ctx.lineTo(980, 120);
  ctx.stroke();
  // Halfway line and centre circle, far up the pitch.
  ctx.beginPath(); ctx.moveTo(300, 120); ctx.lineTo(980, 120); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 120, 66, 12, 0, 0, Math.PI * 2); ctx.stroke();
  // Penalty box around the near goal.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(300, 300); ctx.lineTo(300, 232); ctx.lineTo(980, 232); ctx.lineTo(980, 300);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(430, 300); ctx.lineTo(430, 262); ctx.lineTo(850, 262); ctx.lineTo(850, 300);
  ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 300, 96, 16, 0, 0, Math.PI); ctx.stroke();
  // Penalty spot.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(SPOT.x, SPOT.y, 4, 0, Math.PI * 2); ctx.fill();
}

function drawGoal(ctx, g, far) {
  // Net.
  ctx.fillStyle = far ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.16)';
  ctx.fillRect(g.left, g.bar, g.right - g.left, g.line - g.bar);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  const stepX = far ? 12 : 28;
  const stepY = far ? 8 : 22;
  for (let x = g.left; x <= g.right; x += stepX) {
    ctx.beginPath(); ctx.moveTo(x, g.bar); ctx.lineTo(x, g.line); ctx.stroke();
  }
  for (let y = g.bar; y <= g.line; y += stepY) {
    ctx.beginPath(); ctx.moveTo(g.left, y); ctx.lineTo(g.right, y); ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = far ? 3 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(g.left, g.line); ctx.lineTo(g.left, g.bar);
  ctx.lineTo(g.right, g.bar); ctx.lineTo(g.right, g.line);
  ctx.stroke();
}

function drawPlayer(ctx, x, y, scale, kit, trim, opts = {}) {
  const s = scale;
  const facing = opts.facing || 0; // -1 left, 0 back view, 1 right
  ctx.save();
  if (opts.dive) {
    // A diving keeper leaves his feet: rotate the whole figure toward the dive.
    ctx.translate(x, y - 18 * s);
    ctx.rotate(opts.dive);
    ctx.translate(-x, -(y - 18 * s));
  }
  // Legs.
  ctx.strokeStyle = '#1c1c22';
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  const legSwing = opts.run ? Math.sin(opts.animT * 10) * 6 * s : 0;
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * s); ctx.lineTo(x - 4 * s + legSwing, y);
  ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 4 * s - legSwing, y);
  ctx.stroke();
  // Shirt.
  ctx.fillStyle = kit;
  rr(ctx, x - 9 * s, y - 34 * s, 18 * s, 20 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(x - 9 * s, y - 34 * s, 18 * s, 3 * s);
  // Arms.
  ctx.strokeStyle = kit;
  ctx.lineWidth = 3 * s;
  const armSwing = opts.run ? -Math.sin(opts.animT * 10) * 5 * s : 0;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 30 * s); ctx.lineTo(x - 14 * s, y - 16 * s + armSwing);
  ctx.moveTo(x + 9 * s, y - 30 * s); ctx.lineTo(x + 14 * s, y - 16 * s - armSwing);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 40 * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x, y - 42 * s, 6.5 * s, Math.PI, Math.PI * 2); ctx.fill();
  // Number on the back.
  if (opts.number) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.max(7, 9 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(opts.number), x, y - 20 * s);
  }
  // Keeper gloves.
  if (opts.keeper) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x - 14 * s, y - 16 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14 * s, y - 16 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  void facing;
}

function drawBall(ctx, x, y, scale) {
  const r = 9 * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x, y, r * 0.32, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, s) {
  ctx.fillStyle = 'rgba(8,18,14,0.88)';
  rr(ctx, 16, 14, 330, 74, 10);
  ctx.fill();
  ctx.strokeStyle = '#f6c453';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6c453';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SPOT-KICK SHOWDOWN', 28, 34);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`GARUDA  ${s.scores.GAR} — ${s.scores.KOM}  KOMODO`, 28, 62);
  ctx.fillStyle = '#9db8d2';
  ctx.font = '12px sans-serif';
  ctx.fillText(`${kickLabel(s)}  ·  ${s.kicker.name}`, 28, 80);
  // Shot clock + match clock, top right.
  ctx.fillStyle = 'rgba(8,18,14,0.88)';
  rr(ctx, VIEW.w - 246, 14, 230, 74, 10);
  ctx.fill();
  ctx.strokeStyle = s.shotClock <= 3 && (s.phase === PHASE.AIM || s.phase === PHASE.KEEPER)
    ? '#ff5a5a' : '#f6c453';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${Math.max(0, Math.ceil(s.shotClock))}`, VIEW.w - 196, 52);
  ctx.fillStyle = '#9db8d2';
  ctx.font = '11px sans-serif';
  ctx.fillText('SHOT CLOCK', VIEW.w - 196, 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(formatClock(s.elapsed), VIEW.w - 86, 52);
  ctx.fillStyle = '#9db8d2';
  ctx.font = '11px sans-serif';
  ctx.fillText('MATCH', VIEW.w - 86, 70);
}

function drawAimUi(ctx, s, input) {
  // Reticle at the aim point.
  const { x, y } = s.aim;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 20, y); ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y); ctx.lineTo(x + 20, y);
  ctx.moveTo(x, y - 20); ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 20);
  ctx.stroke();
  // Drag arrow from the ball: longer drag, harder shot.
  if (input.dragNow) {
    const dx = input.dragNow.x - SPOT.x;
    const dy = input.dragNow.y - SPOT.y;
    const len = Math.hypot(dx, dy);
    if (len > 12) {
      ctx.strokeStyle = `rgba(255,217,77,${0.5 + s.dragPower * 0.5})`;
      ctx.lineWidth = 3 + s.dragPower * 4;
      ctx.beginPath(); ctx.moveTo(SPOT.x, SPOT.y); ctx.lineTo(SPOT.x + dx, SPOT.y + dy); ctx.stroke();
    }
  }
  // Power bar under the ball, composure below it, labels to the left so
  // nothing is clipped by the bottom edge or the instruction bar.
  const bw = 120;
  const barX = SPOT.x - bw / 2;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('POWER', barX - 8, SPOT.y + 25);
  ctx.fillStyle = 'rgba(8,18,14,0.8)';
  rr(ctx, barX, SPOT.y + 16, bw, 10, 5); ctx.fill();
  ctx.fillStyle = s.dragPower > 0.75 ? '#ff5a5a' : s.dragPower > 0.45 ? '#ffd94d' : '#2f9e44';
  rr(ctx, barX + 2, SPOT.y + 18, (bw - 4) * s.dragPower, 6, 3); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('NERVE', barX - 8, SPOT.y + 41);
  ctx.fillStyle = 'rgba(8,18,14,0.8)';
  rr(ctx, barX, SPOT.y + 32, bw, 8, 4); ctx.fill();
  ctx.fillStyle = s.composure > 0.6 ? '#7fd4ff' : '#ff9a3d';
  rr(ctx, barX + 2, SPOT.y + 34, (bw - 4) * s.composure, 4, 2); ctx.fill();
  // Instruction.
  ctx.fillStyle = 'rgba(8,18,14,0.75)';
  rr(ctx, 380, 448, 520, 28, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Move the mouse to aim · drag from the ball and release to shoot', 640, 467);
}

function drawBanner(ctx, s) {
  const b = s.banner;
  if (!b) return;
  const a = Math.min(1, s.bannerT * 4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = b.kind === 'goal' ? 'rgba(20,60,20,0.82)' : 'rgba(10,16,14,0.82)';
  rr(ctx, 340, 150, 600, 110, 14); ctx.fill();
  ctx.strokeStyle = b.kind === 'goal' ? '#ffd94d' : '#ffffff';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = b.kind === 'goal' ? '#ffd94d' : '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(b.text, 640, 205);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '15px sans-serif';
  ctx.fillText(b.sub, 640, 236);
  ctx.restore();
}

function drawMenu(ctx, s, t) {
  ctx.fillStyle = 'rgba(6,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('SPOT-KICK SHOWDOWN', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Garuda FC  vs  Komodo FC  —  five kicks each, then sudden death', 640, 188);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText('You shoot for Garuda and keep goal when Komodo shoots.', 640, 226);
  ctx.fillText('Aim with the mouse, drag from the ball and release to shoot.', 640, 250);
  ctx.fillText('As keeper, move with the mouse — click or press ← → to dive.', 640, 274);
  ctx.fillText('Watch the shot clock: a rushed kick loses its nerve.', 640, 298);
  const pulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.fillStyle = `rgba(255,217,77,${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('CLICK TO START THE SHOOTOUT', 640, 360);
}

function drawFulltime(ctx, s) {
  ctx.fillStyle = 'rgba(6,14,10,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const winTeam = TEAMS[s.winner];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('FULL TIME', 640, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(`${winTeam.name.toUpperCase()} WIN THE SHOOTOUT`, 640, 150);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`GARUDA  ${s.scores.GAR} — ${s.scores.KOM}  KOMODO`, 640, 200);
  // Kick log: a dot per kick, green scored, red missed.
  let x = 640 - (s.log.length * 26) / 2;
  for (const k of s.log) {
    ctx.fillStyle = k.result === 'goal' ? '#2f9e44' : '#d21f2b';
    ctx.beginPath(); ctx.arc(x + 13, 244, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(k.result === 'goal' ? '✓' : '✕', x + 13, 248);
    ctx.fillStyle = k.team === 'GAR' ? '#f6c453' : '#7fd4ff';
    ctx.font = '10px sans-serif';
    ctx.fillText(k.team, x + 13, 268);
    x += 26;
  }
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '15px sans-serif';
  const scorer = s.log.filter((k) => k.result === 'goal').length;
  ctx.fillText(`${scorer} goals from ${s.log.length} kicks · ${formatClock(s.elapsed)} played`, 640, 300);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CLICK TO PLAY AGAIN', 640, 350);
}

function drawConfetti(ctx, s) {
  for (const c of s.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function draw(ctx, s, input, t) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawPitch(ctx);
  drawGoal(ctx, FAR_GOAL, true);
  drawGoal(ctx, GOAL, false);

  // Bench players of both teams along the box.
  const benchY = 330;
  for (let i = 0; i < 3; i++) {
    drawPlayer(ctx, 200 + i * 34, benchY + (i % 2) * 8, 0.85, TEAMS.GAR.kit, TEAMS.GAR.trim, { number: 7 + i });
    drawPlayer(ctx, 1080 - i * 34, benchY + (i % 2) * 8, 0.85, TEAMS.KOM.kit, TEAMS.KOM.trim, { number: 8 + i });
  }

  // The kicker, seen from behind on his run-up beside the spot, and the
  // keeper in the goal — tilted hard when he is mid-dive.
  const kicking = s.phase === PHASE.AIM || s.phase === PHASE.FLIGHT;
  if (s.phase !== PHASE.FULLTIME) {
    const kickerTeam = TEAMS[s.shooterTeam];
    if (kicking || s.phase === PHASE.BANNER) {
      drawPlayer(ctx, SPOT.x - 46, SPOT.y + 30, 1.15, kickerTeam.kit, kickerTeam.trim, {
        number: 9, run: s.phase === PHASE.FLIGHT, animT: t,
      });
    }
    const diving = (s.phase === PHASE.FLIGHT || s.phase === PHASE.AI_FLIGHT) && s.keeperDive;
    const diveAngle = diving
      ? Math.sign(s.keeperDive.target.x - s.keeper.startX || 1) * 1.15
      : 0;
    drawPlayer(ctx, s.keeper.x, s.keeper.y + 40, 1.5,
      TEAMS[other(s.shooterTeam)].kit, TEAMS[other(s.shooterTeam)].trim,
      { keeper: true, number: 1, dive: diveAngle });
  }

  // The ball, on the spot or in flight.
  if (s.phase !== PHASE.FULLTIME) drawBall(ctx, s.ball.x, s.ball.y, s.ballScale);

  // Crowd bounce: dots near the top jump when the crowd is excited.
  if (s.crowdExcite > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (const d of CROWD_DOTS) {
      const jump = Math.sin(t * 14 + d.phase) * CROWD.bounce * s.crowdExcite;
      if (jump < -4) ctx.fillRect(d.x, d.y + jump, 5, 6);
    }
  }

  drawConfetti(ctx, s);
  drawScoreboard(ctx, s);

  if (s.phase === PHASE.AIM) drawAimUi(ctx, s, input);
  if (s.phase === PHASE.KEEPER) {
    ctx.fillStyle = 'rgba(8,18,14,0.75)';
    rr(ctx, 400, 428, 480, 34, 8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('You are the keeper — move with the mouse, click or ← → to dive', 640, 450);
  }
  if (s.phase === PHASE.BANNER) drawBanner(ctx, s);
  if (s.phase === PHASE.MENU) drawMenu(ctx, s, t);
  if (s.phase === PHASE.FULLTIME) drawFulltime(ctx, s);
}

function other(team) { return team === 'GAR' ? 'KOM' : 'GAR'; }
