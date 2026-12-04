// Vela Drift — the ship.
// The Kestrel's flight model: real thrust, real drift, and a course
// plotter for the mouse. Fuel is the only thing between the ship and
// the dark, so every burn is a decision.

import { TUNING, PLANETS, STAR } from './config.js';

/** Turn rate: the ship swings round fast enough to feel nimble. */
const TURN_RATE = 3.4;

/**
 * One physics step. `keys` is the held-key set from input.js; `dt` is
 * seconds since the last step (clamped by the caller).
 */
export function updateShip(state, keys, dt) {
  const ship = state.ship;

  // Steering: A/D or arrows turn the nose; the ship keeps its velocity.
  let turning = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) turning -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) turning += 1;
  ship.angle += turning * TURN_RATE * dt;
  ship.turning = turning;

  // Thrust: W / Up burns the main engine along the nose.
  const wantThrust = keys.has('KeyW') || keys.has('ArrowUp');
  // Brake: S / Down fires the retro thrusters against the velocity,
  // so a pilot can stop without turning the ship around.
  const wantBrake = keys.has('KeyS') || keys.has('ArrowDown');
  let thrusting = false;
  if (wantBrake && state.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 12) {
      thrusting = true;
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      ship.vx -= nx * TUNING.thrustAccel * 0.7 * dt;
      ship.vy -= ny * TUNING.thrustAccel * 0.7 * dt;
      const burn = TUNING.fuelBurnPerSecond * 0.7 * dt;
      state.fuel = Math.max(0, state.fuel - burn);
      state.stats.fuelBurned += burn;
      spawnExhaust(state, dt);
    }
  }
  if (wantThrust && state.fuel > 0) {
    thrusting = true;
    const speed = Math.hypot(ship.vx, ship.vy);
    const push = speed >= TUNING.maxSpeed ? 0.25 : 1;
    ship.vx += Math.cos(ship.angle) * TUNING.thrustAccel * push * dt;
    ship.vy += Math.sin(ship.angle) * TUNING.thrustAccel * push * dt;
    const burn = TUNING.fuelBurnPerSecond * dt;
    state.fuel = Math.max(0, state.fuel - burn);
    state.stats.fuelBurned += burn;
    spawnExhaust(state, dt);
  }

  // The course plotter: a clicked target flies itself. It steers toward
  // a velocity, not a point: fast when far away, gentle when close, and
  // braking when the ship overshoots — so it arrives instead of
  // slingshotting past the target until the tanks run dry.
  if (state.navTarget && !wantThrust) {
    const target = state.navTarget;
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const distance = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (distance < TUNING.autopilotStop && speed < 20) {
      state.navTarget = null;
    } else if (distance > 0.01) {
      // Far out the plotter hurries; close in it creeps, so the ship
      // stops by the target instead of coasting past it.
      const desiredSpeed = distance < 150
        ? Math.min(45, distance * 0.5)
        : Math.min(280, distance * 0.9);
      const steerX = (dx / distance) * desiredSpeed - ship.vx;
      const steerY = (dy / distance) * desiredSpeed - ship.vy;
      const steerMag = Math.hypot(steerX, steerY);
      if (steerMag > 25 && state.fuel > 0) {
        const desired = Math.atan2(steerY, steerX);
        let diff = desired - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, diff));
        if (Math.abs(diff) < 0.5) {
          thrusting = true;
          const power = Math.min(1, steerMag / 200);
          ship.vx += Math.cos(ship.angle) * TUNING.autopilotAccel * power * dt;
          ship.vy += Math.sin(ship.angle) * TUNING.autopilotAccel * power * dt;
          const burn = TUNING.fuelBurnPerSecond * dt;
          state.fuel = Math.max(0, state.fuel - burn);
          state.stats.fuelBurned += burn;
          spawnExhaust(state, dt);
        }
      }
    }
  }

  // Gentle drag, so the ship settles instead of drifting forever.
  const dragFactor = Math.exp(-TUNING.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  // Move, and count the distance for the end screen.
  const step = Math.hypot(ship.vx, ship.vy) * dt;
  state.stats.distanceFlown += step;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.thrusting = thrusting;

  // Scooping hydrogen inside Pyrrhos' cloud ring refills the tanks.
  const giant = PLANETS.find((p) => p.id === 'pyrrhos');
  const fromGiant = Math.hypot(ship.x - giant.x, ship.y - giant.y);
  if (fromGiant > TUNING.scoopInner && fromGiant < TUNING.scoopOuter) {
    state.fuel = Math.min(TUNING.fuelCapacity, state.fuel + TUNING.scoopRatePerSecond * dt);
  }

  // Too close to Aurel burns the hull. The star is not a place to visit.
  const fromStar = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  if (fromStar < STAR.radius + TUNING.starDanger) {
    damageShip(state, TUNING.starDamagePerSecond * dt, 'the star');
  }

  // Out of fuel and barely moving: the tug clock starts.
  if (state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 30) {
    state.tugTimer += dt;
  } else {
    state.tugTimer = 0;
  }

  // Particles age and die.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.scanRings.length - 1; i >= 0; i--) {
    const ring = state.scanRings[i];
    ring.radius += 260 * dt;
    ring.life -= dt;
    if (ring.life <= 0) state.scanRings.splice(i, 1);
  }
}

/** Hull damage, with the reason kept for the lose screen. */
export function damageShip(state, amount, cause) {
  if (state.phase !== 'playing') return;
  state.hull = Math.max(0, state.hull - amount);
  if (state.hull <= 0) {
    state.phase = 'lost';
    state.lostReason = cause === 'the star'
      ? 'The Kestrel flew into Aurel and burned.'
      : 'The Kestrel broke apart in the rocks.';
  }
}

/** Exhaust sparks behind the engine while it burns. */
function spawnExhaust(state, dt) {
  const ship = state.ship;
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  if (Math.random() < dt * 60 && state.particles.length < 240) {
    state.particles.push({
      x: backX + (Math.random() - 0.5) * 5,
      y: backY + (Math.random() - 0.5) * 5,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      life: 0.35 + Math.random() * 0.25,
      size: 1.5 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ffb347' : '#7fd4ff',
    });
  }
}
