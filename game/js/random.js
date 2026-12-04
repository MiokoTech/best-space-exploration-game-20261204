// Vela Drift — deterministic randomness.
// One small seeded generator (mulberry32) so the starfield, the nebulae
// and the asteroid belts look the same on every load. A survey game
// should not re-roll its sky.

/** A tiny seeded PRNG. Same seed, same sequence, every time. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A hash of two integers, stable for a given pair. Good for per-rock wobble. */
export function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Build the background starfield: three parallax layers of stars spread
 * over a square much larger than the system, plus a few soft nebula
 * blobs. The renderer draws each layer at its own parallax factor.
 */
export function makeStarfield(seed) {
  const rand = mulberry32(seed);
  const layers = [];
  const counts = [260, 150, 70];
  const spread = 5200;
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    for (let i = 0; i < counts[layer]; i++) {
      stars.push({
        x: (rand() - 0.5) * spread * 2,
        y: (rand() - 0.5) * spread * 2,
        size: 0.6 + rand() * (1.1 + layer * 0.5),
        twinkle: rand() * Math.PI * 2,
        warm: rand() < 0.22,
      });
    }
    layers.push(stars);
  }
  const nebulae = [];
  const nebulaColors = ['#2a3a6e', '#4a2a5e', '#1e4a4a', '#5e2a3a'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: (rand() - 0.5) * 7200,
      y: (rand() - 0.5) * 7200,
      radius: 500 + rand() * 700,
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  return { layers, nebulae };
}

/**
 * Build one asteroid belt: rocks on a ring with seeded angles, radii,
 * sizes and spin. The same seed always builds the same belt, so the
 * shortcut through the rocks is a place you can learn. `keepOut` is a
 * list of { x, y, radius } circles — planets and the station — that no
 * rock may overlap, so a world never hides inside a boulder.
 */
export function makeBelt(belt, keepOut = []) {
  const rand = mulberry32(belt.seed);
  const rocks = [];
  for (let i = 0; i < belt.rocks; i++) {
    const angle = rand() * Math.PI * 2;
    const distance = belt.inner + rand() * (belt.outer - belt.inner);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const size = 8 + rand() * 18;
    const clear = keepOut.every((spot) => Math.hypot(x - spot.x, y - spot.y) > spot.radius + size + 40);
    if (!clear) continue;
    const points = [];
    const corners = 7 + Math.floor(rand() * 4);
    for (let c = 0; c < corners; c++) {
      points.push(0.72 + rand() * 0.5);
    }
    rocks.push({
      x,
      y,
      size,
      points,
      rotation: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.12,
      gray: 90 + Math.floor(rand() * 70),
    });
  }
  return rocks;
}
