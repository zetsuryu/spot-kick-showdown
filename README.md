# Spot-Kick Showdown

[![make.fun bounty](https://img.shields.io/badge/make.fun-Make%20the%20best%20soccer%20game-blue)](https://make.fun/c/best-soccer-game-20261207-1600)

A penalty-shootout soccer game for the [make.fun "Make the best soccer game" bounty](https://make.fun/c/best-soccer-game-20261207-1600).

Garuda FC vs Komodo FC: five kicks each, then sudden death. You shoot for
Garuda — aim with the mouse, drag from the ball and release to shoot, watching
your power and composure — and you keep goal when Komodo shoots: move with the
mouse, click or press ← → to dive. A shot clock counts down every kick, and a
rushed kick loses its nerve. The shootout ends with a full-time card, a kick
log and the winner.

## Play

Serve `game/` with any static server and open `game/index.html` in a desktop
browser, or run `node serve.ts` (serves on http://localhost:8080). No network
requests, no build step — plain HTML, CSS and JavaScript on a canvas, with
synthesized WebAudio sound (whistle, kick, crowd) and no audio files.

## Controls

- **Mouse** — aim the reticle inside the goal; drag from the ball and release
  to shoot (longer drag = harder shot, sideways drag = curve).
- **Mouse / ← →** — as keeper, shuffle along the line; click or an arrow key
  to dive.
- **M** — mute. **R** — restart after full time. **Enter** — start from the menu.

## Files

- `game/index.html` — the page; `game/src/` — one job per file: `config.js`
  (teams, kickers, timings), `state.js` (the shootout machine), `physics.js`
  (ball flight and keeper dives), `render.js` (pitch, goals, scoreboard),
  `input.js`, `audio.js` (synthesized sound), `random.js`, `shots.js`
  (deterministic screenshot scenes), `main.js` (the frame loop).
- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with the kit's `buildDossier`.
- `screenshots/` — 4 real renders of the game's own code (1280×480):
  cover (aim), ball in flight with the keeper diving, GOAL!, full time.

## License

MIT — see `LICENSE`. Original idea, art, sounds and names; nothing copied
from a commercial game.
