// Vela Drift — game state.
// One plain object holds the whole mission: the ship, the clock, the
// cargo, the log, and what has been found. Every other module reads or
// updates this object; none of them owns a second copy of it.

import { PLANETS, DERELICTS, TUNING, SHIP_START } from './config.js';

/** A fresh mission, ship parked by the station with full tanks. */
export function createState() {
  return {
    phase: 'title', // title | playing | paused | won | lost
    time: 0, // mission clock, seconds of play
    ship: {
      x: SHIP_START.x, y: SHIP_START.y, angle: SHIP_START.angle, vx: 0, vy: 0,
      thrusting: false, turning: 0,
    },
    camera: { x: SHIP_START.x, y: SHIP_START.y, zoom: 1 },
    fuel: TUNING.fuelCapacity,
    hull: TUNING.hullCapacity,
    ore: 0,
    credits: 25,
    artifacts: [], // names of the artifacts recovered
    surveyed: new Set(), // planet ids scanned
    harvested: new Set(), // planet ids landed on and mined
    boarded: new Set(), // derelict ids boarded
    navTarget: null, // { x, y, label } or null
    log: [],
    particles: [],
    scanRings: [],
    stats: {
      fuelBurned: 0,
      scans: 0,
      landings: 0,
      dockings: 0,
      rocksHit: 0,
      distanceFlown: 0,
    },
    message: '', // one-line context hint for the HUD
    messageUntil: 0,
    lostReason: '',
    winTime: 0,
    tugTimer: 0, // seconds spent drifting with no fuel
    muted: false,
  };
}

/** Write a line into the exploration log (newest last, capped at 40). */
export function addLog(state, text) {
  const stamp = formatClock(state.time);
  state.log.push({ time: stamp, text });
  if (state.log.length > 40) state.log.shift();
}

/** Mission clock as MM:SS. */
export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

/** Flash a short hint in the HUD's message line. */
export function flashMessage(state, text, seconds = 3) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

/** How many planets are surveyed, out of the eight. */
export function surveyCount(state) {
  return state.surveyed.size;
}

/** Has the mission been won: every world surveyed, every artifact home. */
export function checkWin(state) {
  return (
    state.surveyed.size >= TUNING.winSurveys &&
    state.artifacts.length >= TUNING.winArtifacts
  );
}

/** The nearest thing worth interacting with, for the HUD hint. */
export function nearestInteractable(state) {
  const { x, y } = state.ship;
  let best = null;
  let bestDistance = Infinity;
  const consider = (distance, kind, target) => {
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { kind, target, distance };
    }
  };
  for (const planet of PLANETS) {
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    consider(d, 'planet', planet);
  }
  for (const wreck of DERELICTS) {
    const d = Math.hypot(wreck.x - x, wreck.y - y);
    consider(d, 'derelict', wreck);
  }
  return best;
}

/** Score: surveys, ore, artifacts and time. Shown on the end screens. */
export function computeScore(state) {
  const surveyPoints = state.surveyed.size * 100;
  const artifactPoints = state.artifacts.length * 250;
  const orePoints = state.ore * 5;
  const timeBonus = state.phase === 'won' ? Math.max(0, 1800 - Math.floor(state.winTime)) : 0;
  return surveyPoints + artifactPoints + orePoints + timeBonus;
}
