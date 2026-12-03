// ship.js — the SS Kestrel: thrust, drift, fuel, hull, cargo.
// Newtonian-ish: thrust adds velocity, space keeps it. Fuel burns only
// while thrusting; a slow solar trickle keeps a stranded pilot alive.
// Pure logic: drawing lives in render.js, input lives in input.js.

export const SHIP = {
  maxFuel: 100,
  maxHull: 100,
  thrust: 260, // px per second squared
  maxSpeed: 420,
  drag: 0.12, // per second, gentle — drift is real but controllable
  fuelBurn: 5.5, // per second at full thrust
  solarTrickle: 0.5, // per second, always
  scoopRate: 26, // fuel per second inside Pyrrhos' clouds
  radius: 14,
};

export class Kestrel {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // nose up at launch
    this.fuel = SHIP.maxFuel;
    this.hull = SHIP.maxHull;
    this.ore = 0;
    this.data = 0;
    this.credits = 0;
    this.thrusting = false;
    this.thrustFlame = 0; // 0..1, eases in and out for the render
    this.dead = false;
  }

  // dir: {x, y} unit vector from input. dt in seconds.
  // Returns fuel actually burned this tick.
  applyThrust(dir, dt) {
    if (this.dead) return 0;
    if (this.fuel <= 0) {
      this.thrusting = false;
      return 0;
    }
    const mag = Math.hypot(dir.x, dir.y);
    if (mag < 0.05) {
      this.thrusting = false;
      return 0;
    }
    const nx = dir.x / mag;
    const ny = dir.y / mag;
    this.vx += nx * SHIP.thrust * dt;
    this.vy += ny * SHIP.thrust * dt;
    this.angle = Math.atan2(ny, nx);
    this.thrusting = true;
    const burn = SHIP.fuelBurn * dt;
    this.fuel = Math.max(0, this.fuel - burn);
    return burn;
  }

  update(dt) {
    if (this.dead) return;
    // Drag: space is not quite empty, and a little drag keeps the
    // ship flyable instead of a runaway slide.
    const dragFactor = Math.max(0, 1 - SHIP.drag * dt);
    this.vx *= dragFactor;
    this.vy *= dragFactor;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > SHIP.maxSpeed) {
      this.vx = (this.vx / speed) * SHIP.maxSpeed;
      this.vy = (this.vy / speed) * SHIP.maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Solar trickle: panels drink starlight even while adrift.
    this.fuel = Math.min(SHIP.maxFuel, this.fuel + SHIP.solarTrickle * dt);
    // Flame eases toward the thrust state for a soft visual.
    const target = this.thrusting ? 1 : 0;
    this.thrustFlame += (target - this.thrustFlame) * Math.min(1, dt * 10);
    this.thrusting = false;
  }

  // Bounce off a rock: lose hull, keep flying.
  collideAsteroid(rock) {
    const dx = this.x - rock.x;
    const dy = this.y - rock.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    // Push out of the rock and reflect velocity.
    const overlap = rock.r + SHIP.radius - d;
    this.x += nx * overlap;
    this.y += ny * overlap;
    const dot = this.vx * nx + this.vy * ny;
    if (dot < 0) {
      this.vx -= 2 * dot * nx;
      this.vy -= 2 * dot * ny;
      this.vx *= 0.6;
      this.vy *= 0.6;
    }
    this.hull = Math.max(0, this.hull - 8);
    if (this.hull <= 0) this.dead = true;
    return 8;
  }

  scoopFuel(dt) {
    const before = this.fuel;
    this.fuel = Math.min(SHIP.maxFuel, this.fuel + SHIP.scoopRate * dt);
    return this.fuel - before;
  }

  refuelAtStation(cost) {
    if (this.credits < cost) return false;
    this.credits -= cost;
    this.fuel = SHIP.maxFuel;
    return true;
  }

  repairAtStation(cost) {
    if (this.credits < cost) return false;
    this.credits -= cost;
    this.hull = SHIP.maxHull;
    return true;
  }

  sellOre(pricePerUnit) {
    const gained = this.ore * pricePerUnit;
    this.credits += gained;
    this.ore = 0;
    return gained;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // True while the ship is inside a planet's or site's scan ring.
  inScanRange(target, range) {
    return Math.hypot(target.x - this.x, target.y - this.y) <= range;
  }

  // True while close enough to land, dock or scoop.
  inCollectRange(target, range) {
    return Math.hypot(target.x - this.x, target.y - this.y) <= range;
  }

  // Mission score: credits banked, ore and data carried, surveys done,
  // minus a small tax on dawdling.
  score(surveys, elapsedSeconds) {
    const raw =
      this.credits + this.ore * 5 + this.data * 100 + surveys * 150 - elapsedSeconds * 0.5;
    return Math.max(0, Math.round(raw));
  }
}
