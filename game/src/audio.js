// Sound: every effect is synthesized with WebAudio, no audio files.
// The context is created lazily on the first user gesture; screenshot runs
// never touch it, so a headless render stays silent and never throws.

let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch { /* audio is decoration, never fatal */ }
}

function noise(dur, vol, filterFreq) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch { /* audio is decoration, never fatal */ }
}

export const sfx = {
  click() { tone(660, 0.07, 'square', 0.08); },
  whistle(long = false) {
    tone(2350, long ? 0.7 : 0.22, 'square', 0.12);
    if (long) setTimeout(() => tone(2350, 0.5, 'square', 0.12), 750);
  },
  kick(power = 0.7) { noise(0.12, 0.25 + power * 0.3, 300); tone(140, 0.1, 'sine', 0.3, 60); },
  cheer() { noise(1.6, 0.32, 900); tone(523, 0.5, 'sine', 0.05, 784); },
  groan() { noise(1.1, 0.2, 420); tone(220, 0.7, 'sawtooth', 0.04, 160); },
  save() { noise(0.18, 0.3, 500); tone(180, 0.15, 'sine', 0.25, 90); },
  post() { tone(1180, 0.25, 'triangle', 0.18, 900); tone(880, 0.2, 'triangle', 0.12); },
};
