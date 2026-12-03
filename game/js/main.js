// main.js — Vela Drift: game state, loop, and rules.
// Owns the mission: thrust, scan, land, dock, scoop, win and loss.
// The world is drawn by render.js, the panels by hud.js.

import { buildWorld, allTargets, nearestPlanet, nearestSite, scanRangeOf, collectRangeOf, distance } from "./world.js";
import { Kestrel, SHIP } from "./ship.js";
import { ExplorationLog, formatClock, formatStamp } from "./log.js";
import { Input } from "./input.js";
import { AudioSys } from "./audio.js";
import { Hud } from "./hud.js";
import { drawWorld, drawMinimap, createCamera, followCamera, VIEW_W, VIEW_H } from "./render.js";

const SCAN_TIME = 2.6; // seconds a scan takes once started
const REFUEL_COST = 20; // credits for a full tank at Aurel Orbital
const REPAIR_COST = 30; // credits for a full hull repair
const ORE_PRICE = 5; // credits per unit of ore sold
const ARTIFACT_VALUE = 50; // credits paid per artifact recovered

const params = new URLSearchParams(location.search);
const DEMO = params.has("demo");

export function createGame() {
  const world = buildWorld(20261204);
  const ship = new Kestrel(2600, 2620); // just off Aurel Prime, under the Orbital
  const state = {
    world,
    ship,
    log: new ExplorationLog(),
    phase: DEMO ? "playing" : "title", // title | playing | paused | ended
    elapsed: 0,
    target: null,
    scan: { progress: 0, target: null },
    camera: createCamera(),
    autopilot: false,
    time: 0,
    victory: false,
    endReason: "",
    demo: DEMO,
    scooping: false,
    stats: { scans: 0, landings: 0, scooped: 0, collisions: 0, refuels: 0 },
  };
  return state;
}

function stamp(state) {
  return formatStamp(state.elapsed);
}

function say(state, text, kind = "info") {
  state.log.add(stamp(state), text, kind);
}

export function setTarget(state, target) {
  state.target = target;
  state.autopilot = !!target;
  if (target) {
    say(state, `Nav plot set: ${target.name} — ${Math.round(distance(state.ship.x, state.ship.y, target.x, target.y)).toLocaleString()} km out.`);
  }
}

function nearestTarget(state, wx, wy) {
  const targets = allTargets(state.world);
  let best = null;
  let bestD = Infinity;
  for (const t of targets) {
    const d = distance(wx, wy, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  // Only accept the click if it lands near something (within its body
  // plus a generous margin), so empty space clears the target instead.
  if (best && bestD <= best.r + 90) return best;
  return null;
}

function startScan(state) {
  const t = state.target;
  if (!t || state.scan.progress > 0) return false;
  if (!state.world.planets.includes(t)) return false;
  if (t.surveyed) return false;
  const d = distance(state.ship.x, state.ship.y, t.x, t.y);
  if (d > scanRangeOf(t)) return false;
  state.scan = { progress: 0.001, target: t };
  say(state, `Scanning ${t.name}… sensor sweep running.`);
  return true;
}

function finishScan(state, audio) {
  const t = state.scan.target;
  state.scan = { progress: 0, target: null };
  if (!t) return;
  t.scanned = true;
  state.stats.scans += 1;
  audio.scanDone();
  const bits = [];
  if (t.ore > 0) bits.push(`${t.ore} units of ore`);
  if (t.fuel > 0) bits.push(`${t.fuel} units of fuel to scoop`);
  if (t.data > 0) bits.push(`${t.data} data cache${t.data > 1 ? "s" : ""}`);
  const found = bits.length ? bits.join(", ") : "nothing but rock and silence";
  say(state, `Scan complete: ${t.name} holds ${found}.`, "find");
  say(state, t.desc);
}

function landOrDock(state, audio, hud) {
  const t = state.target;
  const ship = state.ship;
  if (!t) return;
  const d = distance(ship.x, ship.y, t.x, t.y);
  if (d > collectRangeOf(t)) {
    audio.error();
    hud.toast("Too far — close in before you try that.");
    return;
  }

  if (t.kind === "station") {
    dockAtStation(state, audio, hud);
    return;
  }
  if (t.kind === "derelict") {
    boardDerelict(state, audio, hud, t);
    return;
  }
  // Planets: landing surveys the world and hauls its ore.
  if (!t.scanned) {
    audio.error();
    hud.toast("Survey teams need a scan first — press E.");
    return;
  }
  if (t.surveyed) {
    audio.error();
    hud.toast(`${t.name} is already surveyed. Nothing left to haul.`);
    return;
  }
  t.surveyed = true;
  state.stats.landings += 1;
  ship.ore += t.ore;
  if (t.data > 0) {
    ship.data += t.data;
    ship.credits += t.data * ARTIFACT_VALUE;
  }
  audio.discovery();
  hud.flash();
  say(state, `Surveyed ${t.name}: +${t.ore} ore hauled aboard${t.data ? `, +${t.data} artifact${t.data > 1 ? "s" : ""} recovered (+${t.data * ARTIFACT_VALUE} cr)` : ""}.`, "good");
  checkVictory(state, audio, hud);
}

function dockAtStation(state, audio, hud) {
  const ship = state.ship;
  const lines = [];
  if (ship.ore > 0) {
    const gained = ship.sellOre(ORE_PRICE);
    lines.push(`sold ${gained / ORE_PRICE} ore for ${gained} cr`);
  }
  if (ship.fuel < SHIP.maxFuel && ship.credits >= REFUEL_COST) {
    ship.refuelAtStation(REFUEL_COST);
    state.stats.refuels += 1;
    lines.push(`tank refuelled (−${REFUEL_COST} cr)`);
  } else if (ship.fuel < SHIP.maxFuel) {
    lines.push("not enough credits to refuel — sell ore first");
  }
  if (ship.hull < SHIP.maxHull && ship.credits >= REPAIR_COST) {
    ship.repairAtStation(REPAIR_COST);
    lines.push(`hull repaired (−${REPAIR_COST} cr)`);
  } else if (ship.hull < SHIP.maxHull) {
    lines.push("hull patched free of charge — the Orbital likes you");
    ship.hull = SHIP.maxHull;
  }
  audio.dock();
  say(state, `Docked at Aurel Orbital: ${lines.length ? lines.join("; ") : "nothing to trade — tanks full, hull sound."}.`, "good");
  hud.toast("Docked at Aurel Orbital.");
}

function boardDerelict(state, audio, hud, site) {
  if (site.looted) {
    audio.error();
    hud.toast("This wreck is already picked clean.");
    return;
  }
  site.looted = true;
  state.ship.data += 1;
  state.ship.credits += ARTIFACT_VALUE;
  audio.discovery();
  hud.flash();
  say(state, `Boarded ${site.name}: artifact recovered (+1 DATA, +${ARTIFACT_VALUE} cr). ${site.desc}`, "find");
  checkVictory(state, audio, hud);
}

function checkVictory(state, audio, hud) {
  const surveyed = state.world.planets.filter((p) => p.surveyed).length;
  if (surveyed >= state.world.planets.length && state.ship.data >= 5) {
    endGame(state, audio, hud, true, "Every world charted, every artifact home.");
  }
}

function endGame(state, audio, hud, victory, reason) {
  if (state.phase === "ended") return;
  state.phase = "ended";
  state.victory = victory;
  state.endReason = reason;
  audio.setThrust(false);
  const surveyed = state.world.planets.filter((p) => p.surveyed).length;
  const score = state.ship.score(surveyed, state.elapsed);
  if (victory) {
    audio.victory();
    say(state, "MISSION COMPLETE — the Reach is charted.", "good");
  } else {
    say(state, `MISSION LOST — ${reason}`, "bad");
  }
  hud.showEnd({
    victory,
    kicker: victory ? "MISSION COMPLETE" : "MISSION LOST",
    title: victory ? "THE REACH IS CHARTED" : "THE KESTREL IS DARK",
    text: victory
      ? "Eight worlds surveyed, five artifacts recovered. The cartographers of Aurel Prime will sing about this run — and the Kestrel's name goes on the wall of the Orbital."
      : reason,
    stats: [
      ["FINAL SCORE", score],
      ["PLANETS SURVEYED", `${surveyed} / ${state.world.planets.length}`],
      ["ARTIFACTS", `${state.ship.data} / 5`],
      ["ORE ABOARD", state.ship.ore],
      ["CREDITS", state.ship.credits],
      ["MISSION TIME", formatClock(state.elapsed)],
      ["SCANS", state.stats.scans],
      ["LANDINGS", state.stats.landings],
    ],
  });
}

// ---- per-frame update -------------------------------------------------

function updatePlaying(state, input, audio, hud, dt) {
  const ship = state.ship;
  state.elapsed += dt;

  // Keyboard thrust, or the autopilot's gentle push toward the target.
  let thrust = input.thrustVector();
  if ((thrust.x === 0 && thrust.y === 0) && state.autopilot && state.target) {
    const dx = state.target.x - ship.x;
    const dy = state.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    const arrive = collectRangeOf(state.target) + 30;
    if (d > arrive) {
      // Slow down as we arrive: thrust only while under cruise speed.
      const desired = Math.min(1, d / 400);
      if (ship.speed() < 300 * desired + 40) {
        thrust = { x: dx / d, y: dy / d };
      }
    } else {
      // Arrived: kill velocity so the pilot can work the target.
      ship.vx *= Math.max(0, 1 - dt * 2.5);
      ship.vy *= Math.max(0, 1 - dt * 2.5);
    }
  } else if (thrust.x !== 0 || thrust.y !== 0) {
    state.autopilot = false; // manual thrust takes the helm
  }

  const burned = ship.applyThrust(thrust, dt);
  ship.update(dt);
  audio.setThrust(burned > 0);

  // Keep the ship inside the Reach.
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.x > state.world.size - m) { ship.x = state.world.size - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y > state.world.size - m) { ship.y = state.world.size - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroid collisions: a thud, hull damage, a log entry.
  for (const rock of state.world.asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + SHIP.radius) {
      const lost = ship.collideAsteroid(rock);
      state.stats.collisions += 1;
      audio.thud();
      say(state, `Hull strike in the asteroid field — −${lost} hull.`, "bad");
      hud.hint("Hull damage! Get clear of the rocks, then dock at Aurel Orbital.");
      break;
    }
  }
  if (ship.dead) {
    endGame(state, audio, hud, false, "The Kestrel broke apart in the asteroid field. The Reach keeps its wrecks.");
    return;
  }

  // Fuel scooping inside Pyrrhos' clouds.
  const pyrrhos = state.world.planets.find((p) => p.id === "pyrrhos");
  const inClouds = pyrrhos && distance(ship.x, ship.y, pyrrhos.x, pyrrhos.y) < pyrrhos.r + 60;
  if (inClouds) {
    const gained = ship.scoopFuel(dt);
    if (gained > 0) {
      state.stats.scooped += gained;
      state.scooping = true;
      hud.hint("Scooping fuel from Pyrrhos' clouds…");
    }
  } else if (state.scooping) {
    // Left the clouds: drop the scoop hint so it never lies.
    state.scooping = false;
    hud.hint("Fly close to a planet, then scan it.");
  }

  // Out of fuel and adrift far from help: a slow, honest end.
  if (ship.fuel <= 0 && ship.speed() < 12) {
    const { site } = nearestSite(state.world, ship.x, ship.y);
    const nearHelp = site && site.station && distance(ship.x, ship.y, site.x, site.y) < 500;
    if (!nearHelp) {
      endGame(state, audio, hud, false, "Fuel dry and adrift, too far from the Orbital for a tow. The stars do not hurry.");
      return;
    }
  }

  // Scan progress.
  if (state.scan.progress > 0 && state.scan.target) {
    state.scan.progress += dt / SCAN_TIME;
    if (state.scan.progress >= 1) finishScan(state, audio);
  }

  // Mouse click: pick the nearest target under the cursor.
  if (input.mouse.clicked) {
    const w = input.screenToWorld(input.mouse.clickX, input.mouse.clickY, state.camera);
    const picked = nearestTarget(state, w.x, w.y);
    setTarget(state, picked);
    if (!picked) hud.hint("Empty space. Click a planet, a derelict or the station to plot a course.");
  }

  // Action keys.
  if (input.wasPressed("e")) {
    if (!startScan(state)) {
      const t = state.target;
      if (t && !state.world.planets.includes(t)) {
        audio.error();
        hud.toast("Only planets can be scanned. Derelicts are boarded with F.");
      } else if (t && t.surveyed) {
        hud.toast(`${t.name} is already surveyed.`);
      } else {
        audio.error();
        hud.toast("Nothing in scan range — fly closer to a planet first.");
      }
    } else {
      audio.scanPing();
    }
  }
  if (input.wasPressed("f")) landOrDock(state, audio, hud);
  if (input.wasPressed("m")) {
    const muted = audio.toggleMute();
    hud.toast(muted ? "Sound off." : "Sound on.");
  }

  // Demo autopilot: the showcase pilot flies, scans and lands on its own
  // so screenshots show a mission in full swing.
  if (state.demo) demoPilot(state, audio, hud);

  followCamera(state.camera, ship.x, ship.y);
}

// The demo pilot: pick the nearest unscanned planet, fly to it, scan,
// land, then move on. It never docks and never dies on camera.
function demoPilot(state, audio, hud) {
  const ship = state.ship;
  if (state.scan.progress > 0) return;
  const t = state.target;
  if (!t || (state.world.planets.includes(t) && t.surveyed)) {
    const next = state.world.planets
      .filter((p) => !p.surveyed)
      .sort((a, b) => distance(ship.x, ship.y, a.x, a.y) - distance(ship.x, ship.y, b.x, b.y))[0];
    if (next) setTarget(state, next);
    return;
  }
  const d = distance(ship.x, ship.y, t.x, t.y);
  if (d <= scanRangeOf(t) && state.world.planets.includes(t) && !t.scanned) {
    startScan(state);
    audio.scanPing();
  } else if (d <= collectRangeOf(t) && t.scanned && !t.surveyed) {
    landOrDock(state, audio, hud);
  }
}

// ---- boot and frame loop ----------------------------------------------

function boot() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const minimap = document.getElementById("minimap");
  const mctx = minimap.getContext("2d");
  const input = new Input(canvas);
  const audio = new AudioSys();
  const hud = new Hud();

  let state = createGame();
  input.onFirstGesture = () => {
    audio.ensure();
    audio.resume();
  };

  if (state.demo) {
    // Mid-mission showcase state: some cargo, some log, a live target.
    state.ship.fuel = 82;
    state.ship.ore = 14;
    state.ship.data = 1;
    state.ship.credits = 120;
    say(state, "Departed Aurel Orbital — tanks full, holds empty, stars ahead.", "info");
    say(state, "Surveyed Aurel Prime: +12 ore hauled aboard.", "good");
    say(state, "Derelict Meridian boarded: artifact recovered (+1 DATA, +50 cr).", "find");
    const thessa = state.world.planets.find((p) => p.id === "thessa");
    setTarget(state, thessa);
    state.ship.x = 1500;
    state.ship.y = 1450;
    state.ship.vx = 60;
    state.ship.vy = 40;
    followCamera(state.camera, state.ship.x, state.ship.y);
    hud.hideOverlays();
  }

  document.getElementById("launchBtn").addEventListener("click", () => {
    audio.ensure();
    audio.resume();
    state.phase = "playing";
    hud.hideOverlays();
    say(state, "Kestrel away — the Reach is open. Fly safe, pilot.");
    hud.toast("Launched! Click a planet to plot a course.");
  });
  document.getElementById("resumeBtn").addEventListener("click", () => {
    state.phase = "playing";
    hud.hideOverlays();
  });
  document.getElementById("againBtn").addEventListener("click", () => restart());
  document.getElementById("scanBtn").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    if (startScan(state)) audio.scanPing();
  });
  document.getElementById("landBtn").addEventListener("click", () => {
    if (state.phase !== "playing") return;
    landOrDock(state, audio, hud);
  });

  function restart() {
    const keepDemo = state.demo;
    state = createGame();
    state.demo = keepDemo;
    if (keepDemo) {
      state.phase = "playing";
      hud.hideOverlays();
    } else {
      hud.showOverlay("titleScreen");
    }
    hud.renderedLogCount = 0;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (state.phase === "playing") {
      if (input.wasPressed("p")) {
        state.phase = "paused";
        audio.setThrust(false);
        hud.showOverlay("pauseScreen");
      } else {
        updatePlaying(state, input, audio, hud, dt);
      }
    } else if (state.phase === "paused") {
      if (input.wasPressed("p")) {
        state.phase = "playing";
        hud.hideOverlays();
      }
    } else if (state.phase === "ended") {
      if (input.wasPressed("r")) restart();
    }

    // Draw every frame, whatever the phase — the title screen shows the
    // Reach behind its card, and the end screen keeps the last view.
    state.time += dt;
    drawWorld(ctx, state.world, state.ship, state.target, state.scan.progress, state.camera, state.time);
    drawMinimap(mctx, state.world, state.ship, state.target);
    hud.update(state);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Title screen: gentle drift over the home world while waiting.
  followCamera(state.camera, 2600, 2450);
  requestAnimationFrame(frame);

  // Test hook: headless runs and the dossier can read live state.
  window.__velaDrift = {
    state: () => state,
    version: "1.0.0",
  };
}

document.addEventListener("DOMContentLoaded", boot);

