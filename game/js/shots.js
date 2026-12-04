// Vela Drift — showcase scenes.
// The four demo scenes the screenshots are taken from (?demo=1..4).
// Each one parks the Kestrel somewhere worth looking at, fills the log
// with the finds of a mission in progress, and freezes the flight so
// the frame is stable. Nothing here changes how the game plays; it
// only stages the four pictures.

import { PLANETS, DERELICTS } from './config.js';
import { addLog } from './state.js';

/** Park the ship, set the numbers, write the log. One scene per number. */
export function applyDemo(state, scene) {
  state.phase = 'demo';
  state.time = 0;
  const ship = state.ship;

  const placeShip = (x, y, angle) => {
    ship.x = x;
    ship.y = y;
    ship.angle = angle;
    ship.vx = 0;
    ship.vy = 0;
    ship.thrusting = true; // a lit engine reads better in a still frame
    state.camera.x = x;
    state.camera.y = y;
  };

  if (scene === 1) {
    // Thessa at dawn: the first scan, dunes below, log just opened.
    const thessa = PLANETS.find((p) => p.id === 'thessa');
    placeShip(thessa.x - 260, thessa.y + 150, -0.5);
    state.fuel = 78;
    state.hull = 100;
    state.ore = 0;
    state.credits = 25;
    state.surveyed.add('thessa');
    state.scanRings.push({ x: thessa.x, y: thessa.y, radius: thessa.radius + 30, life: 1.2 });
    state.time = 174;
    addLog(state, 'Launched from Aurel Orbital. The Reach is open.');
    addLog(state, 'Thessa: dune seas over buried riverbeds. Silicate ore, easy digging.');
    addLog(state, 'Surveyed Thessa (1/8). Next: Kargath, bearing north-west.');
  } else if (scene === 2) {
    // Mirell and the Tamsin: ocean world, a wreck in the same frame.
    const mirell = PLANETS.find((p) => p.id === 'mirell');
    const tamsin = DERELICTS.find((d) => d.id === 'tamsin');
    placeShip(mirell.x + 300, mirell.y - 220, 2.4);
    state.fuel = 61;
    state.hull = 86;
    state.ore = 22; // Thessa 12 + Kargath 10, nothing sold yet
    state.credits = 25;
    state.artifacts.push('Tamsin Manifest');
    state.boarded.add('tamsin');
    state.surveyed.add('thessa');
    state.surveyed.add('kargath');
    state.surveyed.add('mirell');
    state.harvested.add('thessa');
    state.harvested.add('kargath');
    state.time = 642;
    addLog(state, 'Kargath: lava flows still warm. Basalt and thermal vents worth the risk.');
    addLog(state, 'Tamsin: hold full of ore nobody came back for. The manifest is the artifact.');
    addLog(state, 'Artifact recovered: Tamsin Manifest (1/5).');
    addLog(state, 'Mirell: one ocean, no land. Brine minerals and kelp beds the labs will pay for.');
    addLog(state, 'Surveyed Mirell (3/8). Ore aboard: 22 units.');
  } else if (scene === 3) {
    // Home at the Orbital: a full hold, three artifacts, mid-mission.
    const station = PLANETS.find((p) => p.id === 'orbital');
    placeShip(station.x + 150, station.y + 90, 2.9);
    state.fuel = 100;
    state.hull = 100;
    // Hold after the sale: 22 + 14 + 11 + 8 = 55 ore aboard, 47 sold
    // for 141 credits, 8 left; 25 + 141 - 10 dock fee = 156 credits.
    state.ore = 8;
    state.credits = 156;
    state.artifacts.push('Tamsin Manifest', 'Meridian Log', 'Aurel Beacon');
    state.boarded.add('tamsin');
    state.boarded.add('meridian');
    ['thessa', 'kargath', 'mirell', 'voss9', 'nadir'].forEach((id) => state.surveyed.add(id));
    ['thessa', 'kargath', 'mirell', 'voss9', 'nadir'].forEach((id) => state.harvested.add(id));
    state.time = 1185;
    addLog(state, 'Docked at Aurel Orbital. Sold 47 ore for 141 credits.');
    addLog(state, 'Full service at the Orbital: tanks full, hull patched (10 cr).');
    addLog(state, 'Artifact recovered: Aurel Beacon (3/5).');
    addLog(state, 'Surveyed Voss-9 (5/8). Three worlds left: Pyrrhos, the Veil, and the far belt.');
  } else {
    // The Veil: the anomaly, violet and strange, with Pyrrhos behind.
    const veil = PLANETS.find((p) => p.id === 'veil');
    placeShip(veil.x - 320, veil.y - 120, 0.6);
    state.fuel = 44;
    state.hull = 72;
    state.ore = 8; // the 8 units kept after the Orbital sale
    state.credits = 156; // unchanged since the dock: no sales since
    state.artifacts.push('Tamsin Manifest', 'Meridian Log', 'Aurel Beacon', 'Ilya Charts');
    state.boarded.add('tamsin');
    state.boarded.add('meridian');
    state.boarded.add('ilya');
    ['thessa', 'kargath', 'mirell', 'voss9', 'nadir', 'pyrrhos'].forEach((id) => state.surveyed.add(id));
    ['thessa', 'kargath', 'mirell', 'voss9', 'nadir'].forEach((id) => state.harvested.add(id));
    state.scanRings.push({ x: veil.x, y: veil.y, radius: veil.radius + 40, life: 1.2 });
    state.time = 1740;
    addLog(state, 'Ilya: her charts map a route through the outer belt. Priceless and free.');
    addLog(state, 'Artifact recovered: Ilya Charts (4/5).');
    addLog(state, "Lyra's Veil: the sky folds here. Instruments disagree with themselves.");
    addLog(state, 'Surveyed Pyrrhos (6/8). One world left, and the Veil is watching.');
  }
}
