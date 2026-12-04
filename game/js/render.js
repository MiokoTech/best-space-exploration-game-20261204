// Vela Drift — rendering.
// Everything the eye sees, drawn on one canvas: the starfield, the
// nebulae, Aurel and its eight worlds, the wrecks, the rocks, the
// Kestrel, and the little map in the corner. No images, no assets —
// every pixel is drawn by this file from the state.

import { STAR, PLANETS, DERELICTS } from './config.js';
import { makeStarfield } from './random.js';
import { allRocks } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 800;

/** The view: canvas size, letterbox scale, and the two transforms. */
export function createView(canvas) {
  const view = {
    canvas,
    ctx: canvas.getContext('2d'),
    width: VIEW_W,
    height: VIEW_H,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      view.scale = Math.min(w / VIEW_W, h / VIEW_H) * dpr;
      view.offsetX = (canvas.width - VIEW_W * view.scale) / 2;
      view.offsetY = (canvas.height - VIEW_H * view.scale) / 2;
    },
    screenToWorld(sx, sy) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const lx = (sx * dpr - view.offsetX) / view.scale;
      const ly = (sy * dpr - view.offsetY) / view.scale;
      return { x: lx - VIEW_W / 2 + view.cameraX, y: ly - VIEW_H / 2 + view.cameraY };
    },
    cameraX: 0,
    cameraY: -680,
  };
  view.resize();
  return view;
}

const starfield = makeStarfield(20261204);

/** Draw one frame. `time` is seconds since load, for twinkles. */
export function render(view, state, time) {
  const { ctx } = view;
  const camX = state.camera.x;
  const camY = state.camera.y;
  view.cameraX = camX;
  view.cameraY = camY;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, view.canvas.width, view.canvas.height);

  // Camera transform: the view is VIEW_W x VIEW_H, centred on the ship.
  ctx.setTransform(
    view.scale, 0, 0, view.scale,
    view.offsetX + (VIEW_W / 2 - camX) * view.scale,
    view.offsetY + (VIEW_H / 2 - camY) * view.scale,
  );

  drawNebulae(ctx, camX, camY);
  drawStars(ctx, camX, camY, time);
  drawStar(ctx, time);
  for (const planet of PLANETS) drawPlanet(ctx, planet, time);
  for (const wreck of DERELICTS) drawDerelict(ctx, wreck, time);
  drawRocks(ctx);
  drawScanRings(ctx, state);
  drawNavLine(ctx, state);
  drawShip(ctx, state, time);
  drawParticles(ctx, state);
  drawLabels(ctx, state);

  // The minimap and the vignette live in screen space, not world space.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawMinimap(view, state);
  drawVignette(view);
}

function drawNebulae(ctx, camX, camY) {
  for (const neb of starfield.nebulae) {
    const px = (neb.x - camX) * 0.25;
    const py = (neb.y - camY) * 0.25;
    const gradient = ctx.createRadialGradient(px, py, 0, px, py, neb.radius);
    gradient.addColorStop(0, neb.color + '26');
    gradient.addColorStop(1, neb.color + '00');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(px, py, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, camX, camY, time) {
  const factors = [0.15, 0.35, 0.6];
  starfield.layers.forEach((layer, index) => {
    const factor = factors[index];
    for (const star of layer) {
      const px = (star.x - camX * factor) % 10400;
      const py = (star.y - camY * factor) % 10400;
      const x = px < -5200 ? px + 10400 : px > 5200 ? px - 10400 : px;
      const y = py < -5200 ? py + 10400 : py > 5200 ? py - 10400 : py;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.warm ? '#ffd9a0' : '#dfe9ff';
      ctx.fillRect(x, y, star.size, star.size);
    }
  });
  ctx.globalAlpha = 1;
}

function drawStar(ctx, time) {
  const pulse = 1 + 0.03 * Math.sin(time * 0.8);
  const glow = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, STAR.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 200, 90, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 150, 50, 0.18)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(
    STAR.x - STAR.radius * 0.25, STAR.y - STAR.radius * 0.25, 0,
    STAR.x, STAR.y, STAR.radius * pulse,
  );
  body.addColorStop(0, STAR.core);
  body.addColorStop(0.6, STAR.color);
  body.addColorStop(1, '#e07b1f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanet(ctx, planet, time) {
  const { x, y, radius: r } = planet;
  // Halo for the anomaly, so the Veil reads as strange at a glance.
  if (planet.kind === 'anomaly') {
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
    halo.addColorStop(0, 'rgba(154, 111, 208, 0.30)');
    halo.addColorStop(1, 'rgba(154, 111, 208, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cloud ring for the gas giant: the scoop zone, drawn as a band.
  if (planet.kind === 'gas') {
    ctx.strokeStyle = 'rgba(242, 201, 143, 0.28)';
    ctx.lineWidth = 90;
    ctx.beginPath();
    ctx.arc(x, y, r + 55, 0, Math.PI * 2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, planet.light);
  body.addColorStop(0.55, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface marks, one style per kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.kind === 'gas') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(122, 74, 34, 0.35)' : 'rgba(242, 201, 143, 0.30)';
      ctx.fillRect(x - r, y - r + (i * r * 2) / 5, r * 2, r * 0.28);
    }
    ctx.fillStyle = 'rgba(180, 60, 40, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - r * 0.4 + i * r * 0.4, y + (i - 1) * r * 0.4, r * 0.32, 0.2, Math.PI - 0.4);
      ctx.stroke();
    }
  } else if (planet.kind === 'volcanic') {
    ctx.strokeStyle = 'rgba(255, 138, 77, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.2);
    ctx.lineTo(x - r * 0.1, y + r * 0.1);
    ctx.lineTo(x + r * 0.3, y - r * 0.3);
    ctx.moveTo(x + r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y + r * 0.1);
    ctx.stroke();
  } else {
    // Craters for the rocky kinds.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    const craters = planet.kind === 'ice'
      ? [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.45, 0.1]]
      : [[-0.35, 0.1, 0.18], [0.3, -0.25, 0.14], [0.05, 0.4, 0.11], [0.45, 0.15, 0.09]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // The station gets a ring and spokes instead of a surface.
  if (planet.kind === 'station') {
    ctx.strokeStyle = '#e8f2fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r - 10, y);
    ctx.lineTo(x + r + 10, y);
    ctx.moveTo(x, y - r - 10);
    ctx.lineTo(x, y + r + 10);
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 80, 80, ${blink})`;
    ctx.beginPath();
    ctx.arc(x + r + 10, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDerelict(ctx, wreck, time) {
  ctx.save();
  ctx.translate(wreck.x, wreck.y);
  ctx.rotate(Math.sin(time * 0.2 + wreck.x) * 0.05);
  ctx.fillStyle = '#6b5a44';
  ctx.strokeStyle = '#3d3226';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(10, -12);
  ctx.lineTo(28, 0);
  ctx.lineTo(10, 12);
  ctx.lineTo(-26, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 180, 84, 0.8)';
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-26, 8);
  ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(time * 2.4 + wreck.y);
  ctx.fillStyle = `rgba(255, 120, 80, ${blink})`;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRocks(ctx) {
  for (const rock of allRocks()) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);
    ctx.fillStyle = `rgb(${rock.gray}, ${rock.gray}, ${rock.gray + 8})`;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    rock.points.forEach((scale, i) => {
      const angle = (i / rock.points.length) * Math.PI * 2;
      const px = Math.cos(angle) * rock.size * scale;
      const py = Math.sin(angle) * rock.size * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawScanRings(ctx, state) {
  for (const ring of state.scanRings) {
    ctx.strokeStyle = `rgba(127, 212, 255, ${Math.max(0, ring.life)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawNavLine(ctx, state) {
  if (!state.navTarget) return;
  const { x, y } = state.ship;
  const target = state.navTarget;
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, state, time) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  // The hull: a dart with swept fins and a bright nose stripe.
  ctx.fillStyle = '#dfe8f2';
  ctx.strokeStyle = '#5a6b7d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-14, 14);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2b7fc4';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(6, -4);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass.
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A soft glow around the ship so it never gets lost in the dark.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 46);
  glow.addColorStop(0, 'rgba(127, 212, 255, 0.10)');
  glow.addColorStop(1, 'rgba(127, 212, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLabels(ctx, state) {
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const planet of PLANETS) {
    const surveyed = state.surveyed.has(planet.id);
    const isTarget = state.navTarget && state.navTarget.label === planet.name;
    ctx.fillStyle = isTarget
      ? '#7fd4ff'
      : surveyed ? 'rgba(140, 230, 170, 0.95)' : 'rgba(223, 233, 255, 0.85)';
    ctx.fillText(
      planet.name + (surveyed ? ' ✓' : ''),
      planet.x,
      planet.y - planet.radius - 10,
    );
    // The plotted course's target also shows its distance, so the
    // pilot can tell at a glance how far the burn will be.
    if (isTarget) {
      const distance = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(127, 212, 255, 0.8)';
      ctx.fillText(Math.round(distance) + ' units', planet.x, planet.y - planet.radius - 28);
      ctx.font = '600 13px system-ui, sans-serif';
    }
  }
  ctx.fillStyle = 'rgba(255, 180, 84, 0.9)';
  for (const wreck of DERELICTS) {
    ctx.fillText(wreck.name, wreck.x, wreck.y - 34);
  }
}

function drawMinimap(view, state) {
  const { ctx } = view;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = 190 * dpr;
  const h = 150 * dpr;
  const x0 = view.canvas.width - w - 16 * dpr;
  const y0 = 16 * dpr;
  const scale = w / 5200;
  const toMapX = (wx) => x0 + (wx + 2600) * scale;
  const toMapY = (wy) => y0 + (wy + 2600) * (h / 5200);

  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 8 * dpr);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(toMapX(0), toMapY(0), 4 * dpr, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of PLANETS) {
    ctx.fillStyle = state.surveyed.has(planet.id) ? '#8ce6aa' : planet.color;
    ctx.beginPath();
    ctx.arc(toMapX(planet.x), toMapY(planet.y), 3 * dpr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffb454';
  for (const wreck of DERELICTS) {
    ctx.fillRect(toMapX(wreck.x) - 2 * dpr, toMapY(wreck.y) - 2 * dpr, 4 * dpr, 4 * dpr);
  }
  if (state.navTarget) {
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(toMapX(state.navTarget.x), toMapY(state.navTarget.y), 4 * dpr, 0, Math.PI * 2);
    ctx.stroke();
  }
  const sx = toMapX(state.ship.x);
  const sy = toMapY(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3.5 * dpr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(sx, sy, 6 * dpr, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(223, 233, 255, 0.75)';
  ctx.font = `${11 * dpr}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('AUREL REACH', x0 + 8 * dpr, y0 + h - 8 * dpr);
}

function drawVignette(view) {
  const { ctx } = view;
  const gradient = ctx.createRadialGradient(
    view.canvas.width / 2, view.canvas.height / 2, Math.min(view.canvas.width, view.canvas.height) * 0.42,
    view.canvas.width / 2, view.canvas.height / 2, Math.max(view.canvas.width, view.canvas.height) * 0.75,
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.canvas.width, view.canvas.height);
}
