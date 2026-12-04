// Vela Drift — input.
// Keyboard and mouse, and nothing else. The game never reads a key it
// does not list here, and every action key is named where it is used.

import { PLANETS, DERELICTS } from './config.js';

/** The live input state: held keys, mouse position, and fresh clicks. */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false },
    clicked: null, // { x, y } in canvas pixels, consumed by the loop
    pressed: new Set(), // keys pressed since the last frame, consumed too
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(event.code);
      input.keys.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    // A lost window must not leave a key stuck down: clear the held
    // keys and any press the loop has not read yet.
    input.keys.clear();
    input.pressed.clear();
    input.clicked = null;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  return input;
}

/** Clear the per-frame presses after the loop has read them. */
export function endFrameInput(input) {
  input.pressed.clear();
  input.clicked = null;
}

/**
 * Turn a canvas click into a navigation target: the nearest planet,
 * derelict or station within a generous radius of the click, else a
 * bare point in space to drift to.
 */
export function clickToTarget(state, view, click) {
  const world = view.screenToWorld(click.x, click.y);
  let best = null;
  let bestDistance = Infinity;
  const consider = (x, y, label) => {
    const d = Math.hypot(x - world.x, y - world.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = { x, y, label };
    }
  };
  for (const planet of PLANETS) consider(planet.x, planet.y, planet.name);
  for (const wreck of DERELICTS) consider(wreck.x, wreck.y, wreck.name);
  if (best && bestDistance < 160) {
    state.navTarget = best;
    return best.label;
  }
  state.navTarget = { x: world.x, y: world.y, label: 'Drift point' };
  return 'Drift point';
}
