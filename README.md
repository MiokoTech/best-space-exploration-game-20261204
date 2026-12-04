# best-space-exploration-game-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/MiokoTech/best-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/MiokoTech/best-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Vela Drift — The Aurel Reach**: an original, complete space exploration
game that runs offline in a desktop browser from static files. Pilot the
survey ship SS Kestrel through eight worlds, scan and survey every
planet, recover five lost artifacts, and mind your fuel — the Reach does
not send rescue parties.

## Run it

```sh
node serve.ts
# open http://localhost:8080/ and click LAUNCH THE KESTREL
```

No build step, no network, no libraries. Everything the game shows and
sounds is drawn and synthesized by the page itself.

## The game

- **Explore**: eight hand-placed worlds around the star Aurel — desert
  Thessa, volcanic Kargath, ocean Mirell, ice Voss-9, the gas giant
  Pyrrhos, the barren artifact world Nadir, the anomaly Lyra's Veil, and
  the station Aurel Orbital.
- **Decide**: thrust burns fuel; far worlds pay more. Scoop hydrogen
  from Pyrrhos' clouds, or buy a full tank at the Orbital. Asteroid
  belts are shortcuts with teeth, and Aurel itself burns.
- **Discover**: scan a world to learn what it holds, land to haul ore,
  board three derelict ships for artifacts. Every find is written into
  the exploration log.
- **Win**: survey all 8 planets and recover all 5 artifacts. Lose the
  Kestrel's hull in the rocks, and the mission ends in the dark.

## Controls

| Input | Action |
|---|---|
| WASD / Arrow keys | Fire thrusters (fuel burns, drift is real) |
| S / Down arrow | Retro thrusters — brake without turning around |
| Mouse click | Plot a course to a planet, derelict or station |
| E | Scan a planet in range |
| F | Land / collect / board / dock |
| T | Call the rescue tug (stranded, 20 credits) |
| P | Pause · M mute · R fly again |

## Layout

- `game/` — the playable game: `index.html`, `css/style.css`, and ten
  JavaScript modules under `game/js/` (config, random, state, ship,
  world, input, render, audio, shots, main — one clear job each).
- `screenshots/` — four real renders of the game's own code, taken in
  headless Chrome (1280×800) from the `?demo=1..4` showcase scenes.
- `DOSSIER.md` — the full dossier: worlds, systems, controls, and how
  the game was tested.
- `main.ts` — the Node 22 entrypoint: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the kit's
  `buildDossier`.
- `LICENSE` — MIT.

## Status

Built and verified locally: the game loads with zero console errors, a
scripted pilot played the whole mission in Node (33/33 logic checks —
thrust, autopilot, scan, land, board, dock, scoop, tug, and the win),
and the entrypoint produces byte-identical output across two runs. See
`DOSSIER.md` for the test numbers.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7v6ngb2n&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
