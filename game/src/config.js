// Config: everything tunable about Spot-Kick Showdown lives here.
// Teams, kickers, timings and the pitch geometry the renderer uses.

export const VIEW = { w: 1280, h: 480 };

// The goal the player shoots at (near goal, big) and the far goal up the pitch.
export const GOAL = { left: 360, right: 920, bar: 148, line: 302 };
export const FAR_GOAL = { left: 580, right: 700, bar: 52, line: 92 };
export const SPOT = { x: 640, y: 398 };

export const TEAMS = {
  GAR: {
    code: 'GAR', name: 'Garuda FC', short: 'GARUDA',
    kit: '#d21f2b', trim: '#f6c453', socks: '#7a0e16',
    keeper: 'Rizky Ramadhan',
    kickers: [
      { name: 'Bima Prasetyo', placement: 0.86, power: 0.82, nerve: 0.88 },
      { name: 'Raka Wijaya', placement: 0.8, power: 0.9, nerve: 0.8 },
      { name: 'Dimas Anggara', placement: 0.9, power: 0.74, nerve: 0.92 },
      { name: 'Fajar Nugroho', placement: 0.76, power: 0.86, nerve: 0.74 },
      { name: 'Agus Santoso', placement: 0.84, power: 0.78, nerve: 0.84 },
    ],
  },
  KOM: {
    code: 'KOM', name: 'Komodo FC', short: 'KOMODO',
    kit: '#0e7c7b', trim: '#e8f6f3', socks: '#084f4e',
    keeper: 'Wayan Sudiarta',
    kickers: [
      { name: 'I Made Suarta', placement: 0.84, power: 0.8, nerve: 0.86 },
      { name: 'Putu Wirawan', placement: 0.78, power: 0.88, nerve: 0.78 },
      { name: 'Kadek Arya', placement: 0.88, power: 0.76, nerve: 0.9 },
      { name: 'Nyoman Darma', placement: 0.74, power: 0.84, nerve: 0.72 },
      { name: 'Gede Mahendra', placement: 0.82, power: 0.82, nerve: 0.82 },
    ],
  },
};

export const SHOOTOUT = {
  rounds: 5,          // kicks per team before sudden death
  shotClock: 10,      // seconds to take each kick
  kickFlight: 0.62,   // seconds for a full-power ball to reach the line
  keeperReactMin: 0.16,
  keeperReactMax: 0.4,
  keeperReach: 36,    // pixels: glove radius that can stop the ball
  diveSpeed: 1200,    // keeper px per second while diving
  composureDrain: 0.09, // nerve lost per second of the shot clock
  suddenDeathLabel: 'SUDDEN DEATH',
};

export const CROWD = { rows: 4, cols: 96, bounce: 26 };
