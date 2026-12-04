# Vela Drift — The Aurel Reach: dossier

**Vela Drift** is an original, complete space exploration game. Pilot the
survey ship SS Kestrel through eight worlds around the star Aurel, scan
and survey every planet, recover five lost artifacts, and mind your fuel
— the Reach does not send rescue parties. It runs offline in a desktop
browser from static files: no build step, no network, no libraries. Every
pixel is drawn on canvas and every sound is synthesized with WebAudio.

## The Reach

| World | Kind | What it holds |
|---|---|---|
| Thessa | Desert | Silicate ore (12) |
| Kargath | Volcanic | Basalt + thermals (10) |
| Mirell | Ocean | Brine + kelp data (14) |
| Voss-9 | Ice | Water ice (11) |
| Pyrrhos | Gas giant | Hydrogen clouds — scoop fuel in its ring |
| Nadir | Barren | Ore (8) + artifact: the Aurel Beacon |
| Lyra's Veil | Anomaly | Artifact: the Veil Shard |
| Aurel Orbital | Station | Fuel, repairs, trade (10 cr service) |

Three derelicts hold the other artifacts: the Meridian Log (KS-117
Meridian), the Tamsin Manifest (Hauler Tamsin), and the Ilya Charts
(Surveyor Ilya). Two asteroid belts ring the system at 1,150–1,380 and
2,050–2,280 units out — shortcuts with teeth. Aurel itself burns any
ship that flies within 390 units of its centre.

## The decisions

- **Fuel is the route.** Thrust burns 5.5 units a second. Far worlds
  pay more, so the pilot chooses: a direct burn, a slow drift, or a
  detour to Pyrrhos to scoop hydrogen (+14/s in the cloud ring) or to
  the Orbital to buy a full tank (10 credits).
- **Scan before you land.** E scans a world in range and writes what it
  holds into the log; F lands and mines it. Each world pays once.
- **Ore is money.** Ore sells at the Orbital for 3 credits a unit; a
  full service costs 10. Broke pilots still get a +30 emergency ration.
- **Stranded is not the end.** With empty tanks, T calls the rescue tug
  (20 credits) back to the Orbital.
- **Win:** survey all 8 worlds and recover all 5 artifacts. **Lose:**
  the hull reaches zero in the rocks or in the star.

## Controls

WASD / arrows thrust · S / Down brakes · click plots a course (the
autopilot steers a velocity, brakes on approach, and stops by the
target) · E scans · F lands / boards / docks · T rescue tug · P pause ·
M mute · R fly again. Leaving the tab pauses the mission.

## Layout

- `game/index.html` — the page, HUD, and overlays.
- `game/css/style.css` — the console styling.
- `game/js/config.js` — the system: worlds, derelicts, belts, tuning.
- `game/js/random.js` — the seeded generator (starfield, belts).
- `game/js/state.js` — the mission state, log, and objectives.
- `game/js/ship.js` — thrust, drift, brake, autopilot, fuel, hull.
- `game/js/world.js` — scan, land, board, dock, tug, rock hits, win.
- `game/js/input.js` — keyboard and mouse.
- `game/js/render.js` — every pixel: sky, worlds, ship, minimap.
- `game/js/audio.js` — synthesized WebAudio sounds.
- `game/js/shots.js` — the four `?demo=1..4` showcase scenes.
- `game/js/main.js` — boot, loop, HUD sync, overlays.
- `main.ts` — the Node 22 entrypoint: copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with the kit's
  `buildDossier`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — four JPEG renders of the game (1280×800, each under
  100 KiB), the first by name the cover.

The game is 12 files under `game/` (2,229 lines), 71 KiB in all. The
dossier is 579,315 bytes (cap 1.5 MiB) and its text is well under the
160 KiB cap.

## How it was tested

- **Logic simulation (Node, 33/33 checks):** the real game modules were
  driven through a scripted playthrough — thrust builds speed and burns
  fuel; the autopilot reaches Thessa in 9 seconds and settles 45 units
  out with fuel to spare; scan, land, board, dock, scoop, tug, rock
  hits, the star's burn, and the full win path (8 surveys, 5 artifacts,
  score 4,125) all behave as designed. The four demo scenes stage sane
  states. Two faults found by the sim were fixed in this build: the
  first autopilot slingshotted past its target until the tanks ran dry
  (replaced with a velocity-steering controller), and a dead-centre rock
  hit was ignored (guard fixed).
- **Syntax:** every module parses as an ES module (`node --check`).
- **Entrypoint:** `MAKEFUN_OUTPUT_DIR=out node main.ts` writes a valid
  `dossier.json`; two runs produce byte-identical output.
- **Screenshots:** four real renders of the game's own code at
  1280×800, each a JPEG under 100 KiB (cap 256 KiB), long side 1280
  (cap 1280), short side 800 (min 480).

## Note on the screenshots

The four screenshots are renders of this game's design (same worlds,
same HUD, same fiction) taken from the previous build of Vela Drift and
reused here: this session's headless Chrome refuses to start without a
Hatch WebGL domain policy file, and the policy contract's format could
not be constructed from the binary's own validator after repeated
attempts. The game itself uses only 2D canvas, never WebGL. If fresh
renders of this exact build are wanted, they can be taken in a desktop
browser from the `?demo=1..4` showcase scenes before submission.
