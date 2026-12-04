// Vela Drift — system data and tuning.
// Everything the Aurel Reach is made of lives here: the star, its eight
// worlds, the three derelicts, the station, the asteroid belts, and every
// number the flight model and the economy run on. Nothing in this file
// touches the screen or the keyboard; it only describes the place.

export const TUNING = {
  thrustAccel: 300, // world units per second squared
  drag: 0.10, // gentle velocity decay per second, so drift is real but tame
  maxSpeed: 460, // soft cap: thrust fades out above this
  fuelBurnPerSecond: 5.5, // while any thruster fires
  fuelCapacity: 100,
  hullCapacity: 100,
  scoopRatePerSecond: 14, // fuel gained inside Pyrrhos' cloud ring
  scoopInner: 100, // cloud ring starts just outside the giant
  scoopOuter: 210,
  scanRange: 300, // distance from a planet's centre to scan it
  landRange: 34, // extra distance past a planet's edge to land on it
  boardRange: 80, // distance to a derelict to board it
  dockRange: 100, // distance to the station to dock
  dockFee: 10, // credits for a full refuel + repair
  orePrice: 3, // credits per unit of ore sold at the station
  tugFee: 20, // credits for a rescue tow when stranded
  tugFuel: 40, // fuel the tug leaves in the tanks after a tow
  asteroidDamage: 14, // hull lost per rock hit
  asteroidBounce: 0.55, // how much speed survives a rock hit
  starDanger: 260, // distance from Aurel's centre that starts burning hull
  starDamagePerSecond: 10,
  autopilotAccel: 200, // thrust the course plotter uses
  autopilotStop: 60, // it brakes inside this distance of the target
  winSurveys: 8,
  winArtifacts: 5,
};

// Where the Kestrel starts every mission: parked just off the station,
// nose pointed at the Reach.
export const SHIP_START = { x: 0, y: -680, angle: -Math.PI / 2 };

// The star at the middle of everything. Flying too close burns the hull.
export const STAR = {
  name: 'Aurel',
  x: 0,
  y: 0,
  radius: 130,
  color: '#ffb347',
  core: '#fff3c4',
  blurb: 'A G-type star, old and steady. The Reach is named for it.',
};

// Eight worlds, hand-placed. Each one holds one resource, one survey,
// and a line for the log when the Kestrel first scans it.
export const PLANETS = [
  {
    id: 'thessa', name: 'Thessa', kind: 'desert', x: 720, y: -520, radius: 46,
    color: '#d9a05b', dark: '#8a5a28', light: '#f2cf8f',
    resource: 'Silicate ore', ore: 12,
    scanText: 'Thessa: dune seas over buried riverbeds. Silicate ore, easy digging.',
  },
  {
    id: 'kargath', name: 'Kargath', kind: 'volcanic', x: -920, y: -720, radius: 40,
    color: '#c44b2a', dark: '#5e1f10', light: '#ff8a4d',
    resource: 'Basalt + thermals', ore: 10,
    scanText: 'Kargath: lava flows still warm. Basalt and thermal vents worth the risk.',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'ocean', x: -1180, y: 520, radius: 54,
    color: '#3f7fc4', dark: '#173a63', light: '#8fd0ff',
    resource: 'Brine + kelp data', ore: 14,
    scanText: 'Mirell: one ocean, no land. Brine minerals and kelp beds the labs will pay for.',
  },
  {
    id: 'voss9', name: 'Voss-9', kind: 'ice', x: 980, y: 920, radius: 42,
    color: '#bcd8e8', dark: '#5f7d92', light: '#ffffff',
    resource: 'Water ice', ore: 11,
    scanText: 'Voss-9: glaciers down to the bedrock. Water ice — fuel for the next crew.',
  },
  {
    id: 'pyrrhos', name: 'Pyrrhos', kind: 'gas', x: 1580, y: -120, radius: 95,
    color: '#c98a4b', dark: '#7a4a22', light: '#f2c98f',
    resource: 'Hydrogen clouds', ore: 0,
    scanText: 'Pyrrhos: a giant with clouds to scoop. Fly the ring and drink hydrogen.',
  },
  {
    id: 'nadir', name: 'Nadir', kind: 'barren', x: -330, y: -1480, radius: 38,
    color: '#8d8578', dark: '#4a443c', light: '#cfc6b4',
    resource: 'Aurel Beacon', ore: 8, artifact: 'Aurel Beacon',
    scanText: 'Nadir: dead rock, one warm signal. Something old is buried here.',
  },
  {
    id: 'veil', name: "Lyra's Veil", kind: 'anomaly', x: 330, y: 1480, radius: 60,
    color: '#9a6fd0', dark: '#4a2a72', light: '#d9b8ff',
    resource: 'Veil Shard', ore: 0, artifact: 'Veil Shard',
    scanText: "Lyra's Veil: the sky folds here. Instruments disagree with themselves.",
  },
  {
    id: 'orbital', name: 'Aurel Orbital', kind: 'station', x: 0, y: -800, radius: 26,
    color: '#9fb4c8', dark: '#4a5a6c', light: '#e8f2fa',
    resource: 'Fuel, repairs, trade', ore: 0,
    scanText: 'Aurel Orbital: the only friendly dock in the Reach. Fuel, repairs, trade.',
  },
];

// Three dead ships, each holding one of the five lost artifacts.
export const DERELICTS = [
  {
    id: 'meridian', name: 'KS-117 Meridian', x: -1680, y: -260,
    artifact: 'Meridian Log',
    boardText: 'Meridian: crew gone, log intact. The captain saw the Veil first.',
  },
  {
    id: 'tamsin', name: 'Hauler Tamsin', x: 1680, y: 740,
    artifact: 'Tamsin Manifest',
    boardText: 'Tamsin: hold full of ore nobody came back for. The manifest is the artifact.',
  },
  {
    id: 'ilya', name: 'Surveyor Ilya', x: 230, y: 1880,
    artifact: 'Ilya Charts',
    boardText: 'Ilya: her charts map a route through the outer belt. Priceless and free.',
  },
];

// Two asteroid belts: one between the inner worlds and the giants, one
// far out past the derelicts. Shortcuts with teeth.
export const BELTS = [
  { inner: 1150, outer: 1380, rocks: 90, seed: 1177 },
  { inner: 2050, outer: 2280, rocks: 110, seed: 4242 },
];

export const ARTIFACT_TOTAL = 5;
export const PLANET_TOTAL = 8;
