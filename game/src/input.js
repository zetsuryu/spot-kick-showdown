// Input: mouse position in game coordinates, drag-to-shoot flicks, and the
// keyboard. The game canvas is 1280x480 internally and scales to the window,
// so every pointer event is mapped back into game space here.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    mx: 640, my: 240,           // mouse in game coordinates
    down: false,
    dragStart: null,            // {x, y} where a flick began, or null
    dragNow: null,              // {x, y} current drag point, or null
    clicked: false,             // one-shot: a click happened this frame
    diveKey: 0,                 // -1 dive left, +1 dive right, one-shot
    pressedKeys: new Set(),
    onKey: null,                // callback(key) for menu / restart keys
  };

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW.w,
      y: ((e.clientY - r.top) / r.height) * VIEW.h,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    input.mx = p.x; input.my = p.y;
    if (input.dragStart) input.dragNow = p;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    input.mx = p.x; input.my = p.y;
    input.down = true;
    input.dragStart = p;
    input.dragNow = p;
    input.clicked = true;
  });
  window.addEventListener('pointerup', (e) => {
    input.down = false;
    const p = toGame(e);
    input.dragEnd = { x: p.x, y: p.y, start: input.dragStart };
    input.dragStart = null;
    input.dragNow = null;
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.pressedKeys.add(e.key);
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.diveKey = -1;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.diveKey = 1;
    if (input.onKey) input.onKey(e.key);
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.pressedKeys.delete(e.key));

  // Called once per frame after the game has read the one-shot flags.
  input.endFrame = () => {
    input.clicked = false;
    input.diveKey = 0;
    input.dragEnd = null;
  };

  return input;
}
