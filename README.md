# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/MiokoTech/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/MiokoTech/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Vela Drift — The Aurel Reach**: an original, complete space exploration
game that runs offline in a desktop browser from static files. Pilot the
survey ship SS Kestrel through eight worlds, scan and survey every
planet, recover five lost artifacts, and mind your fuel — the Reach does
not send rescue parties.

## Run it

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080/ and click LAUNCH THE KESTREL
```

No build step, no network, no libraries. Everything the game shows and
sounds is drawn and synthesized by the page itself.

## The game

- **Explore**: eight hand-placed worlds around the star Aurel — desert
  Thessa, volcanic Kargath, ocean Mirell, ice Voss-9, the gas giant
  Pyrrhos, the barren artifact world Nadir, and the anomaly Lyra's Veil.
- **Decide**: thrust burns fuel; far worlds pay more. Scoop fuel from
  Pyrrhos' clouds or buy a tank at Aurel Orbital. Asteroid fields are
  shortcuts with teeth.
- **Discover**: scan a world to learn what it holds, land to haul ore
  and recover data caches, board three derelict ships for artifacts.
  Every find is written into the exploration log.
- **Win**: survey all 8 planets and recover all 5 artifacts. Lose the
  Kestrel's hull in the rocks, and the mission ends in the dark.

## Controls

| Input | Action |
|---|---|
| WASD / Arrow keys | Fire thrusters (fuel burns, drift is real) |
| Mouse click | Plot a course to a planet, derelict or station |
| E | Scan a planet in range |
| F | Land / collect / board / dock |
| P | Pause · M mute · R fly again |

## Layout

- `game/` — the playable game: `index.html`, `css/style.css`, and ten
  JavaScript modules under `game/js/` (state, world, ship, rendering,
  HUD, input, audio, log — one clear job each).
- `screenshots/` — four real renders of the game's own code, taken in
  headless Chrome (1280×800) from the `?demo=1` showcase mode.
- `DOSSIER.md` — the full dossier: worlds, systems, controls, and how
  the game was tested (31/31 logic checks, live browser play test,
  deterministic entrypoint).
- `main.ts` — the Node 22 entrypoint: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`.
- `LICENSE` — MIT.

## Status

Built and verified locally: the game loads with zero console errors,
the demo pilot surveyed 4 planets in 30 seconds of live play, and the
entrypoint produces byte-identical output across two runs. See
`DOSSIER.md` for the test numbers.

> Note: `main.ts` writes a provisional `dossier.json` manifest. Before
> submission it must be regenerated with the kit's `buildDossier`
> (`vendor/makefun-game.ts`) so the sealed gate's dossier check matches
> byte for byte — that kit-CLI step runs at submit time, with the
> entrant's approval.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7v6ngb2n&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
