// Main: wires input, state and render together and runs the frame loop.
// ?shot=cover|action|goal|end&seed=N renders one frozen scene for screenshots;
// without it the game is live. The canvas is 1280x480 internally and scales
// to the window with CSS, so pointer input is mapped back in input.js.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createState, update, PHASE } from './state.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261208');
const state = createState(seed);
const input = createInput(canvas);

canvas.width = VIEW.w;
canvas.height = VIEW.h;

let lastStatus = '';
function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

if (params.has('shot')) {
  applyShot(state, params);
} else {
  input.onKey = (key) => {
    unlockAudio();
    if (key === 'Enter' && state.phase === PHASE.MENU) {
      state.phase = PHASE.AIM;
    }
    if ((key === 'r' || key === 'R') && state.phase === PHASE.FULLTIME) {
      location.reload();
    }
    if (key === 'm' || key === 'M') {
      import('./audio.js').then((m) => m.setMuted(!m.isMuted()));
    }
  };
  canvas.addEventListener('pointerdown', unlockAudio, { once: true });
}

let last = performance.now();
let t = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  update(state, dt, input);
  draw(ctx, state, input, t);
  input.endFrame();
  if (state.phase === PHASE.MENU) announce('Spot-Kick Showdown. Garuda versus Komodo. Click to start the shootout.');
  else if (state.phase === PHASE.FULLTIME) {
    announce(`Full time. ${state.scores.GAR} to ${state.scores.KOM}. Click to play again.`);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
