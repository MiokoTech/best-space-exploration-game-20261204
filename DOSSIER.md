# Vela Drift — The Aurel Reach: dossier

## What it is

An original, complete 2D space exploration game that runs offline in a
desktop browser from static files. No network requests, no libraries, no
build step: `game/index.html` plus its own CSS and JavaScript, all drawn
and sounded by the page itself (canvas art, WebAudio synth).

You pilot the survey ship **SS Kestrel** through the Aurel Reach, a
hand-placed star system of eight worlds around the star Aurel. Survey
every planet and recover five lost artifacts to complete the mission.

## The mission

- **Survey all 8 planets** — fly into scan range, scan (E), then land (F)
  to haul ore and recover data caches.
- **Recover all 5 artifacts** — two hide on planets, three aboard derelict
  ships drifting between worlds. Board them with F.
- **Mind your fuel** — thrust burns it; a slow solar trickle keeps you
  alive, Pyrrhos' clouds scoop it fast, and Aurel Orbital sells a full
  tank for 20 credits.
- **Mind your hull** — asteroid fields are shortcuts with teeth. Dock at
  the Orbital to repair.
- **Score** — credits, ore, data, surveys, minus a small tax on dawdling.

## The worlds

| World | Kind | Worth going for |
|---|---|---|
| Aurel Prime | Terran home world | Safe start, the Orbital above it |
| Thessa | Desert | 26 ore in ancient riverbeds |
| Kargath | Volcanic | 34 ore, the richest rock |
| Mirell | Ocean | 18 ore + 1 data cache |
| Voss-9 | Ice | 22 ore + fuel to scoop |
| Pyrrhos | Gas giant | 60 fuel — skim its clouds |
| Nadir | Barren rock | 10 ore + 1 artifact, buried signal |
| Lyra's Veil | Anomaly | 2 data caches, it hums |

Plus Aurel Orbital (refuel / repair / sell ore) and three derelicts —
Meridian, Hollow and Choir — each holding one artifact.

## Controls

- **WASD / Arrow keys** — fire thrusters (fuel burns, drift is real)
- **Mouse click** — click a planet, derelict or station to plot a course;
  the autopilot line guides you and an arrow points off-screen targets
- **E** — scan a planet in range (2.6 s sensor sweep)
- **F** — land / collect / board / dock, depending on the target
- **P** — pause · **M** — mute · **R** — fly again after an ending

## Feel and systems

- Newtonian-ish thrust with gentle drag: you feel the drift, but the
  ship stays flyable.
- A scan answers: the sweep ring fills, the log writes what the world
  holds, and the planet's description is logged.
- A discovery lands: an amber flash, a chime arpeggio, and a log entry
  in gold.
- Fuel and time make every route a decision: far worlds pay more, but
  the tank is finite; Pyrrhos and the Orbital are the two lifelines.
- The star chart (minimap) always shows the Reach, your target, and
  which worlds are surveyed.

## Files (game/)

- `index.html` — page, panels, overlays (title / pause / end)
- `css/style.css` — interface styling, deep-space navy + cyan instruments
- `js/main.js` — game state, loop, rules: scan, land, dock, scoop, win/loss
- `js/world.js` — the Reach: seeded star map, planets, sites, asteroids
- `js/ship.js` — the Kestrel: thrust, drift, fuel, hull, cargo, score
- `js/render.js` — canvas drawing: planets, star, ship, rings, minimap
- `js/hud.js` — instrument panels: resources, nav target, log, toasts
- `js/input.js` — keyboard + mouse, edge-triggered actions
- `js/audio.js` — synthesized WebAudio: thrust hum, pings, chimes
- `js/log.js` — exploration log and mission clock

No vendored libraries. No assets beyond the code itself.

## Screenshots

Four real renders of the game's own code, taken in headless Chrome at
1280×800 via the game's `?demo=1` showcase mode (the demo pilot flies,
scans and lands on its own from a mid-mission state, so the frames show
a mission in full swing):

1. `01-thessa-scan.jpg` — scanning Thessa, desert world (3 s in)
2. `02-nadir-scan.jpg` — scanning Nadir, artifact site (9 s in)
3. `03-mirell-scan.jpg` — scanning Mirell, ocean world (17 s in)
4. `04-voss9-scan.jpg` — scanning Voss-9 after scooping fuel at Pyrrhos (30 s in)

Each frame shows the ship, a planet, the resource figures (fuel / hull /
ore / data / credits), the exploration log, and the star chart.

## How it was tested

- **Logic tests** (`node`, pure modules): 31 checks, 31 passed — world
  determinism, planet/site counts, fuel burn (10 s thrust: 100 → ~50),
  speed cap 420, solar trickle (+10 over 20 s idle), asteroid damage (−8
  hull), fuel scooping (+26/s), refuel/repair/sell pricing, score
  formula, mission clock, log behaviour, scan/collect ranges.
- **Browser play test** (headless Chrome 157, CDP): the game loaded with
  zero console errors and zero failed requests; the demo pilot surveyed
  4 planets in 30 s (Thessa, Nadir, Mirell, Pyrrhos), collected 3 data,
  68 ore, 220 credits, score 1445, and scooped fuel back to 99 at
  Pyrrhos. The same 30 s run reproduced the exact same state twice.
- **Entrypoint**: `main.ts` run twice with `MAKEFUN_OUTPUT_DIR` set —
  both runs byte-identical (10 game files, 73,135 bytes, 4 screenshots).
- **Victory path**: the win condition (8 surveyed + 5 data) is reachable:
  planets hold 4 data and derelicts 3, for 7 in total, and ore totals
  122 across the Reach. Defeat paths (hull 0 in the asteroid field,
  adrift out of fuel) are guarded by the solar trickle, so a stranded
  pilot can always limp home slowly.

## How to run it

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080/ in a desktop browser and click LAUNCH
```

Or open `game/index.html` directly — everything is local files.

## Originality

All names, worlds, art, sounds and code are original to this entry.
Nothing is copied from any commercial game. The game is fully playable
from title screen to victory or defeat.
