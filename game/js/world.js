// Vela Drift — the world at work.
// Everything the Kestrel can do out there: scan a world, land and mine
// it, board a derelict, dock at the station, call the tug, and the
// rocks that punish a careless route. Pure logic; drawing lives in
// render.js.

import { TUNING, PLANETS, DERELICTS, BELTS, SHIP_START } from './config.js';
import { makeBelt } from './random.js';
import { addLog, flashMessage, checkWin, computeScore } from './state.js';
import { damageShip } from './ship.js';

/** The asteroid belts, built once from their seeds. */
const KEEP_OUT = [
  ...PLANETS.map((p) => ({ x: p.x, y: p.y, radius: p.radius })),
  ...DERELICTS.map((d) => ({ x: d.x, y: d.y, radius: 60 })),
];
const BELT_ROCKS = BELTS.map((belt) => makeBelt(belt, KEEP_OUT));

/** All rocks in all belts, for collision checks. */
export function allRocks() {
  return BELT_ROCKS.flat();
}

/**
 * One world step: rocks drift, collisions land, and the win is checked.
 * Called every frame while the phase is 'playing'.
 */
export function updateWorld(state, dt) {
  // Rocks turn slowly on their own axes.
  for (const rocks of BELT_ROCKS) {
    for (const rock of rocks) {
      rock.rotation += rock.spin * dt;
    }
  }

  // Rock hits: bounce off, lose hull, and the log remembers it.
  const ship = state.ship;
  for (const rock of allRocks()) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const distance = Math.hypot(dx, dy);
    if (distance < rock.size + 14) {
      // A dead-centre hit still has a direction: fall back to straight up.
      const safe = Math.max(distance, 0.01);
      const nx = distance > 0.01 ? dx / safe : 0;
      const ny = distance > 0.01 ? dy / safe : -1;
      const overlap = rock.size + 14 - distance;
      ship.x += nx * overlap;
      ship.y += ny * overlap;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 2 * into * nx;
        ship.vy -= 2 * into * ny;
        ship.vx *= TUNING.asteroidBounce;
        ship.vy *= TUNING.asteroidBounce;
      }
      state.stats.rocksHit += 1;
      addLog(state, 'Hull struck a rock in the belt. Plating held — barely.');
      flashMessage(state, 'Rock hit! Hull ' + Math.round(state.hull) + '%', 2);
      damageShip(state, TUNING.asteroidDamage, 'rocks');
      if (state.phase !== 'playing') return;
      break; // one rock per frame is punishment enough
    }
  }

  // The win: every world surveyed and every artifact aboard.
  if (checkWin(state)) {
    state.phase = 'won';
    state.winTime = state.time;
    state.score = computeScore(state);
    addLog(state, 'MISSION COMPLETE — the Reach is charted. All eight worlds, all five artifacts.');
  }
}

/** Scan the nearest planet in range (key E). */
export function tryScan(state) {
  const { x, y } = state.ship;
  for (const planet of PLANETS) {
    const distance = Math.hypot(planet.x - x, planet.y - y);
    if (distance <= TUNING.scanRange + planet.radius) {
      if (state.surveyed.has(planet.id)) {
        flashMessage(state, planet.name + ' is already surveyed.', 2);
        return 'already';
      }
      state.surveyed.add(planet.id);
      state.stats.scans += 1;
      state.scanRings.push({ x: planet.x, y: planet.y, radius: planet.radius, life: 1.2 });
      addLog(state, planet.scanText);
      flashMessage(state, 'Surveyed ' + planet.name + ' (' + state.surveyed.size + '/8)', 3);
      return 'scanned';
    }
  }
  flashMessage(state, 'Nothing in scan range. Fly closer to a world.', 2);
  return 'none';
}

/** Land, mine, board or dock — one key (F) does the job at hand. */
export function tryInteract(state) {
  const { x, y } = state.ship;

  // The station first: it is the only place that sells fuel and repairs.
  const station = PLANETS.find((p) => p.id === 'orbital');
  if (Math.hypot(station.x - x, station.y - y) <= TUNING.dockRange + station.radius) {
    return dockAtStation(state, station);
  }

  // A derelict: board it and take its artifact.
  for (const wreck of DERELICTS) {
    if (Math.hypot(wreck.x - x, wreck.y - y) <= TUNING.boardRange) {
      if (state.boarded.has(wreck.id)) {
        flashMessage(state, wreck.name + ' is already stripped.', 2);
        return 'already';
      }
      state.boarded.add(wreck.id);
      state.artifacts.push(wreck.artifact);
      addLog(state, wreck.boardText + ' Artifact recovered: ' + wreck.artifact + '.');
      flashMessage(state, 'Artifact recovered: ' + wreck.artifact + ' (' + state.artifacts.length + '/5)', 3);
      return 'boarded';
    }
  }

  // A planet: land, mine its ore, and take its buried artifact if it has one.
  for (const planet of PLANETS) {
    const distance = Math.hypot(planet.x - x, planet.y - y);
    if (distance <= planet.radius + TUNING.landRange) {
      if (planet.id === 'pyrrhos') {
        flashMessage(state, 'Pyrrhos has no surface — scoop its clouds instead.', 3);
        return 'none';
      }
      if (state.harvested.has(planet.id)) {
        flashMessage(state, planet.name + ' is already mined out.', 2);
        return 'already';
      }
      state.harvested.add(planet.id);
      state.stats.landings += 1;
      let text = 'Landed on ' + planet.name + '. Hauled ' + planet.ore + ' ore aboard.';
      if (planet.ore > 0) state.ore += planet.ore;
      if (planet.artifact && !state.artifacts.includes(planet.artifact)) {
        state.artifacts.push(planet.artifact);
        text += ' Artifact recovered: ' + planet.artifact + '.';
      }
      addLog(state, text);
      flashMessage(state, 'Ore +' + planet.ore + ' — cargo ' + state.ore + ' units', 3);
      return 'landed';
    }
  }

  flashMessage(state, 'Nothing to work with here. Fly to a world, a wreck, or the station.', 2);
  return 'none';
}

/** Docking: sell the ore, refuel and repair for the dock fee. */
function dockAtStation(state, station) {
  const sold = state.ore * TUNING.orePrice;
  if (state.ore > 0) {
    state.credits += sold;
    addLog(state, 'Docked at Aurel Orbital. Sold ' + state.ore + ' ore for ' + sold + ' credits.');
    state.ore = 0;
  }
  if (state.credits >= TUNING.dockFee) {
    state.credits -= TUNING.dockFee;
    state.fuel = TUNING.fuelCapacity;
    state.hull = TUNING.hullCapacity;
    state.stats.dockings += 1;
    addLog(state, 'Full service at the Orbital: tanks full, hull patched (' + TUNING.dockFee + ' cr).');
    flashMessage(state, 'Docked — fuel and hull restored.', 3);
  } else {
    // Broke pilots still get an emergency ration; the Reach is not cruel.
    state.fuel = Math.min(TUNING.fuelCapacity, state.fuel + 30);
    addLog(state, 'Docked at the Orbital, short on credits — emergency ration only (+30 fuel).');
    flashMessage(state, 'Emergency ration: +30 fuel. Earn credits to refuel fully.', 3);
  }
  return 'docked';
}

/** Call the rescue tug (key T) when stranded with no fuel. */
export function tryTug(state) {
  if (state.fuel > 0) {
    flashMessage(state, 'Tanks are not empty — the tug will not come for a working ship.', 2);
    return 'none';
  }
  if (state.credits < TUNING.tugFee) {
    flashMessage(state, 'The tug wants ' + TUNING.tugFee + ' credits. You have ' + state.credits + '.', 3);
    return 'none';
  }
  state.credits -= TUNING.tugFee;
  state.ship.x = SHIP_START.x;
  state.ship.y = SHIP_START.y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = SHIP_START.angle;
  state.navTarget = null;
  state.fuel = TUNING.tugFuel;
  state.tugTimer = 0;
  addLog(state, 'Rescue tug hauled the Kestrel back to the Orbital (' + TUNING.tugFee + ' cr).');
  flashMessage(state, 'Towed home. Tanks at ' + TUNING.tugFuel + ' — buy a full fill at the dock.', 3);
  return 'towed';
}
