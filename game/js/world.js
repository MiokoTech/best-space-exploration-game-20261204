// world.js — the Aurel Reach: star map, planets, sites, hazards.
// Deterministic: a seeded generator lays out the same Reach every run,
// so a route learned once stays learned. Pure logic, no DOM.

export const WORLD_SIZE = 5200;
export const PLANET_COUNT = 8;
export const ARTIFACT_COUNT = 5;

// mulberry32 — small deterministic PRNG for stars and asteroids.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// The eight worlds of Aurel. Hand-placed so every route is a real choice:
// near worlds are quick and poor, far worlds are rich and thirsty.
function buildPlanets() {
  return [
    {
      id: "aurel-prime", name: "Aurel Prime", kind: "terran",
      x: 2600, y: 2350, r: 92, color: "#4fae6d", sea: "#2b6cb0",
      desc: "Home world. Blue seas, green continents, the Orbital above it.",
      ore: 12, data: 0, fuel: 0, surveyed: false, scanned: false,
    },
    {
      id: "thessa", name: "Thessa", kind: "desert",
      x: 1400, y: 1200, r: 70, color: "#d9a05b", sea: "#8a5a2b",
      desc: "A dune sea. Ancient riverbeds hide rich ore veins.",
      ore: 26, data: 0, fuel: 0, surveyed: false, scanned: false,
    },
    {
      id: "kargath", name: "Kargath", kind: "volcanic",
      x: 3900, y: 1100, r: 64, color: "#c0392b", sea: "#e67e22",
      desc: "Lava flows and ash storms. Volcanic glass worth a fortune.",
      ore: 34, data: 0, fuel: 0, surveyed: false, scanned: false,
    },
    {
      id: "mirell", name: "Mirell", kind: "ocean",
      x: 1000, y: 3900, r: 80, color: "#2b7fb8", sea: "#173f63",
      desc: "One ocean, no land. Something glints under the ice shelves.",
      ore: 18, data: 1, fuel: 0, surveyed: false, scanned: false,
    },
    {
      id: "voss-9", name: "Voss-9", kind: "ice",
      x: 4100, y: 4000, r: 70, color: "#bcd8e8", sea: "#5f8fb0",
      desc: "A frozen mirror. Frozen gases crack like glass underfoot.",
      ore: 22, data: 0, fuel: 14, surveyed: false, scanned: false,
    },
    {
      id: "pyrrhos", name: "Pyrrhos", kind: "gas-giant",
      x: 2600, y: 4400, r: 132, color: "#c98f4e", sea: "#8a5a2b",
      desc: "A banded giant. Skim its clouds to scoop raw fuel.",
      ore: 0, data: 0, fuel: 60, surveyed: false, scanned: false,
      scoops: true,
    },
    {
      id: "nadir", name: "Nadir", kind: "barren",
      x: 700, y: 2600, r: 56, color: "#8d8d94", sea: "#55555e",
      desc: "A dead rock with a buried signal. Artifact site.",
      ore: 10, data: 1, fuel: 0, surveyed: false, scanned: false,
    },
    {
      id: "lyras-veil", name: "Lyra's Veil", kind: "anomaly",
      x: 4500, y: 2600, r: 42, color: "#9b59b6", sea: "#6c3483",
      desc: "A violet anomaly that should not be there. It hums.",
      ore: 0, data: 2, fuel: 0, surveyed: false, scanned: false,
    },
  ];
}

// Derelicts and the home station: places worth reaching that are not planets.
function buildSites() {
  return [
    {
      id: "aurel-orbital", name: "Aurel Orbital", kind: "station",
      x: 2600, y: 2100, r: 34, color: "#57e6ff",
      desc: "Home station. Refuel and repair here — for a price.",
      station: true,
    },
    {
      id: "derelict-meridian", name: "Derelict Meridian", kind: "derelict",
      x: 1800, y: 3200, r: 26, color: "#ffb454",
      desc: "A silent freighter, holds open. One artifact aboard.",
      artifact: true, looted: false,
    },
    {
      id: "derelict-hollow", name: "Derelict Hollow", kind: "derelict",
      x: 3600, y: 2000, r: 26, color: "#ffb454",
      desc: "A survey skiff, crew gone. One artifact aboard.",
      artifact: true, looted: false,
    },
    {
      id: "derelict-choir", name: "Derelict Choir", kind: "derelict",
      x: 3100, y: 900, r: 26, color: "#ffb454",
      desc: "A chapel-ship, singing to no one. One artifact aboard.",
      artifact: true, looted: false,
    },
  ];
}

// Two asteroid fields: shortcuts through the dark, at a price in hull.
function buildAsteroids(rand) {
  const fields = [
    { cx: 2000, cy: 2000, r: 420, n: 26 },
    { cx: 3400, cy: 3200, r: 380, n: 22 },
  ];
  const rocks = [];
  for (const f of fields) {
    for (let i = 0; i < f.n; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * f.r;
      rocks.push({
        x: f.cx + Math.cos(a) * d,
        y: f.cy + Math.sin(a) * d,
        r: 8 + rand() * 16,
        spin: (rand() - 0.5) * 0.6,
        angle: rand() * Math.PI * 2,
      });
    }
  }
  return rocks;
}

function buildStars(rand, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand() * WORLD_SIZE,
      y: rand() * WORLD_SIZE,
      r: 0.6 + rand() * 1.8,
      tw: rand() * Math.PI * 2,
      tint: rand() < 0.12 ? "#ffd9a0" : rand() < 0.2 ? "#9fd8ff" : "#ffffff",
    });
  }
  return stars;
}

export function buildWorld(seed = 20261204) {
  const rand = mulberry32(seed);
  return {
    seed,
    size: WORLD_SIZE,
    star: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2, r: 180 },
    planets: buildPlanets(),
    sites: buildSites(),
    asteroids: buildAsteroids(rand),
    stars: buildStars(rand, 420),
    nebulae: [
      { x: 1200, y: 900, r: 700, color: "rgba(120, 70, 180, 0.10)" },
      { x: 4200, y: 1500, r: 620, color: "rgba(40, 120, 160, 0.10)" },
      { x: 2400, y: 3800, r: 760, color: "rgba(200, 120, 60, 0.08)" },
    ],
  };
}

// Everything the player can click to target: planets and sites.
export function allTargets(world) {
  return [...world.planets, ...world.sites];
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = distance(x, y, p.x, p.y) - p.r;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, gap: bestD };
}

export function nearestSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    const d = distance(x, y, s.x, s.y) - s.r;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { site: best, gap: bestD };
}

// How far, in world units, the ship must travel to reach a target's
// scan ring. Used by the HUD distance readout and the autopilot.
export function scanRangeOf(target) {
  return target.r + 170;
}

export function collectRangeOf(target) {
  return target.r + 70;
}

// Total ore / data the Reach holds, for the victory tally.
export function worldTotals(world) {
  let ore = 0;
  let data = 0;
  for (const p of world.planets) {
    ore += p.ore;
    data += p.data;
  }
  return { ore, data };
}
