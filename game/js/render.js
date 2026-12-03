// render.js — everything drawn on the main canvas and the minimap:
// starfield, nebulae, the star Aurel, planets with terrain texture,
// derelicts and the station, asteroids, the Kestrel with its flame,
// scan rings, the autopilot line, and the off-screen target arrow.

import { WORLD_SIZE, distance } from "./world.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;

export function createCamera() {
  return { x: 0, y: 0 };
}

export function followCamera(camera, focusX, focusY) {
  camera.x = focusX - VIEW_W / 2;
  camera.y = focusY - VIEW_H / 2;
  // The Reach has edges: clamp so the camera never shows the void.
  camera.x = Math.max(-80, Math.min(WORLD_SIZE - VIEW_W + 80, camera.x));
  camera.y = Math.max(-80, Math.min(WORLD_SIZE - VIEW_H + 80, camera.y));
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > VIEW_W + n.r || sy < -n.r || sy > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, world, cam, time) {
  for (const s of world.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + s.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAurel(ctx, world, cam, time) {
  const sx = world.star.x - cam.x;
  const sy = world.star.y - cam.y;
  const r = world.star.r;
  if (sx < -r * 2 || sx > VIEW_W + r * 2 || sy < -r * 2 || sy > VIEW_H + r * 2) return;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 2.4);
  glow.addColorStop(0, "rgba(255, 214, 130, 0.5)");
  glow.addColorStop(0.35, "rgba(255, 170, 80, 0.16)");
  glow.addColorStop(1, "rgba(255, 170, 80, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
  body.addColorStop(0, "#fff3c4");
  body.addColorStop(0.55, "#ffcf6e");
  body.addColorStop(1, "#e8862e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  // Slow solar shimmer ring.
  ctx.strokeStyle = "rgba(255, 220, 140, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, r + 6 + Math.sin(time * 0.8) * 3, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, "AUREL", sx, sy + r + 22, "#ffd9a0");
}

// Deterministic terrain speckles per planet, from its id hash.
function speckleSeed(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -p.r - 140 || sx > VIEW_W + p.r + 140 || sy < -p.r - 140 || sy > VIEW_H + p.r + 140) return;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(sx, sy, p.r * 0.8, sx, sy, p.r * 1.35);
  halo.addColorStop(0, p.color + "44");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, p.r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Body: lit from the star's direction.
  const lx = p.x - 2600;
  const ly = p.y - 2600;
  const ll = Math.hypot(lx, ly) || 1;
  const gx = sx - (lx / ll) * p.r * 0.35;
  const gy = sy - (ly / ll) * p.r * 0.35;
  const body = ctx.createRadialGradient(gx, gy, p.r * 0.1, sx, sy, p.r);
  body.addColorStop(0, shade(p.color, 70));
  body.addColorStop(0.6, p.color);
  body.addColorStop(1, shade(p.color, -70));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
  ctx.fill();

  // Terrain speckles: seas, craters, bands, by kind.
  let seed = speckleSeed(p.id);
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
  ctx.clip();
  if (p.kind === "gas-giant") {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.16)" : "rgba(120,60,20,0.20)";
      const bandY = sy - p.r + (i * 2 * p.r) / 9;
      ctx.fillRect(sx - p.r, bandY, p.r * 2, p.r * 0.14);
    }
    // The great storm eye.
    ctx.fillStyle = "rgba(200,80,40,0.55)";
    ctx.beginPath();
    ctx.ellipse(sx + p.r * 0.3, sy + p.r * 0.25, p.r * 0.28, p.r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * p.r * 0.85;
      const px = sx + Math.cos(a) * d;
      const py = sy + Math.sin(a) * d;
      const pr = 3 + rnd() * (p.r * 0.16);
      ctx.fillStyle = p.kind === "ocean" || p.kind === "terran" ? p.sea : "rgba(0,0,0,0.22)";
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // Night side: shade the half away from the star.
  const night = ctx.createLinearGradient(sx - p.r, sy - p.r, sx + p.r, sy + p.r);
  night.addColorStop(0, "rgba(0,0,0,0)");
  night.addColorStop(0.55, "rgba(0,0,0,0)");
  night.addColorStop(1, "rgba(0,0,10,0.45)");
  ctx.fillStyle = night;
  ctx.fillRect(sx - p.r, sy - p.r, p.r * 2, p.r * 2);
  ctx.restore();

  // Ring for gas giants and the anomaly.
  if (p.kind === "gas-giant" || p.kind === "anomaly") {
    ctx.strokeStyle = p.kind === "anomaly" ? "rgba(180,120,255,0.5)" : "rgba(220,190,140,0.45)";
    ctx.lineWidth = p.kind === "anomaly" ? 2 : 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.r * 1.5, p.r * 0.34, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Surveyed marker: a green tick; unscanned worlds pulse gently.
  if (p.surveyed) {
    ctx.strokeStyle = "#7dffa8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, p.r + 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (!p.scanned) {
    const pulse = 0.35 + 0.25 * Math.sin(time * 2.4 + p.x);
    ctx.strokeStyle = `rgba(87, 230, 255, ${pulse})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(sx, sy, p.r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  label(ctx, p.name.toUpperCase(), sx, sy + p.r + 22, p.surveyed ? "#7dffa8" : "#cfe9f5");
  if (p.scanned && !p.surveyed) {
    label(ctx, "SCANNED — LAND TO SURVEY", sx, sy + p.r + 38, "#ffb454", 10);
  }
}

function drawSite(ctx, s, cam, time) {
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) return;

  if (s.kind === "station") {
    // Aurel Orbital: a ring station with docking arms.
    ctx.strokeStyle = "#57e6ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, s.r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - s.r, sy);
    ctx.lineTo(sx + s.r, sy);
    ctx.moveTo(sx, sy - s.r);
    ctx.lineTo(sx, sy + s.r);
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 180, 84, ${blink})`;
    ctx.beginPath();
    ctx.arc(sx, sy - s.r - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Derelict: a broken hull, drifting, with a blinking beacon.
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(time * 0.3 + s.x) * 0.2);
    ctx.strokeStyle = "#ffb454";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(10, -10);
    ctx.lineTo(24, 0);
    ctx.lineTo(8, 10);
    ctx.lineTo(-18, 8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-30, -14);
    ctx.stroke();
    ctx.restore();
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + s.y));
    ctx.fillStyle = s.looted ? "rgba(125,255,168,0.9)" : `rgba(255, 107, 107, ${blink})`;
    ctx.beginPath();
    ctx.arc(sx + 26, sy - 12, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, s.name.toUpperCase(), sx, sy + s.r + 20, s.kind === "station" ? "#57e6ff" : "#ffb454");
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = "#6b6f7a";
  ctx.strokeStyle = "rgba(180,190,205,0.5)";
  ctx.lineWidth = 1.5;
  for (const rock of world.asteroids) {
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.r, -rock.r * 0.4);
    ctx.lineTo(-rock.r * 0.4, -rock.r);
    ctx.lineTo(rock.r * 0.6, -rock.r * 0.7);
    ctx.lineTo(rock.r, 0);
    ctx.lineTo(rock.r * 0.5, rock.r * 0.8);
    ctx.lineTo(-rock.r * 0.5, rock.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function label(ctx, text, x, y, color, size = 12) {
  ctx.font = `700 ${size}px Consolas, "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(2,4,10,0.75)";
  const w = ctx.measureText(text).width;
  ctx.fillRect(x - w / 2 - 4, y - size / 2 - 2, w + 8, size + 4);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);
}

// Lighten (positive) or darken (negative) a #rrggbb colour.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Engine flame: flickers with thrust.
  if (ship.thrustFlame > 0.05) {
    const len = 26 * ship.thrustFlame * (0.8 + 0.4 * Math.sin(time * 40));
    const grad = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    grad.addColorStop(0, "rgba(255, 220, 130, 0.95)");
    grad.addColorStop(0.5, "rgba(255, 140, 60, 0.7)");
    grad.addColorStop(1, "rgba(255, 80, 40, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette with cyan trim — the Kestrel's mark.
  ctx.fillStyle = "#dfe9f2";
  ctx.strokeStyle = "#57e6ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1b3a4d";
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hull-critical warning ring.
  if (ship.hull <= 30 && !ship.dead) {
    const pulse = 0.4 + 0.4 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(255, 107, 107, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, ship, target, progress, cam) {
  if (!target) return;
  const sx = target.x - cam.x;
  const sy = target.y - cam.y;
  const r = target.r + 170;
  ctx.strokeStyle = "rgba(87, 230, 255, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (progress > 0) {
    ctx.strokeStyle = "#ffb454";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawAutopilot(ctx, ship, target, cam) {
  if (!target) return;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  ctx.strokeStyle = "rgba(125, 255, 168, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  // Distance readout halfway along the line.
  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;
  const d = Math.round(distance(ship.x, ship.y, target.x, target.y));
  label(ctx, `${d} km`, mx, my - 12, "#7dffa8", 11);
}

function drawOffscreenArrow(ctx, ship, target, cam) {
  if (!target) return;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  if (tx > 40 && tx < VIEW_W - 40 && ty > 40 && ty < VIEW_H - 40) return;
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  const ang = Math.atan2(ty - cy, tx - cx);
  const ax = cx + Math.cos(ang) * (Math.min(VIEW_W, VIEW_H) / 2 - 60);
  const ay = cy + Math.sin(ang) * (Math.min(VIEW_W, VIEW_H) / 2 - 60);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = "rgba(125, 255, 168, 0.9)";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(ctx, target.name.toUpperCase(), ax, ay + 22, "#7dffa8", 11);
}

function drawWorldEdge(ctx, ship) {
  // Faint border when the ship nears the Reach's edge.
  const m = 220;
  const near =
    ship.x < m || ship.y < m || ship.x > WORLD_SIZE - m || ship.y > WORLD_SIZE - m;
  if (!near) return;
  ctx.strokeStyle = "rgba(255, 180, 84, 0.5)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.strokeRect(6, 6, VIEW_W - 12, VIEW_H - 12);
  ctx.setLineDash([]);
  label(ctx, "EDGE OF THE CHARTED REACH", VIEW_W / 2, 26, "#ffb454", 11);
}

export function drawWorld(ctx, world, ship, target, scanProgress, cam, time) {
  // Deep space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, "#040818");
  bg.addColorStop(1, "#02040a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawNebulae(ctx, world, cam);
  drawStars(ctx, world, cam, time);
  drawAurel(ctx, world, cam, time);
  for (const p of world.planets) drawPlanet(ctx, p, cam, time);
  for (const s of world.sites) drawSite(ctx, s, cam, time);
  drawAsteroids(ctx, world, cam);
  drawScanRing(ctx, ship, target, scanProgress, cam);
  drawAutopilot(ctx, ship, target, cam);
  drawShip(ctx, ship, cam, time);
  drawOffscreenArrow(ctx, ship, target, cam);
  drawWorldEdge(ctx, ship);
}

export function drawMinimap(ctx, world, ship, target) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const scale = W / WORLD_SIZE;
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffd9a0";
  ctx.beginPath();
  ctx.arc(world.star.x * scale, world.star.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? "#7dffa8" : p.color;
    ctx.beginPath();
    ctx.arc(p.x * scale, p.y * scale, p.surveyed ? 4 : 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.sites) {
    ctx.fillStyle = s.kind === "station" ? "#57e6ff" : s.looted ? "#7dffa8" : "#ffb454";
    ctx.fillRect(s.x * scale - 2, s.y * scale - 2, 4, 4);
  }
  if (target) {
    ctx.strokeStyle = "#7dffa8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(target.x * scale, target.y * scale, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The Kestrel: a white diamond, always on top.
  ctx.fillStyle = "#ffffff";
  ctx.save();
  ctx.translate(ship.x * scale, ship.y * scale);
  ctx.rotate(ship.angle);
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(87,230,255,0.35)";
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
}
