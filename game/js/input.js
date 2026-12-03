// input.js — keyboard and mouse, with edge-triggered actions.
// WASD / arrows thrust, click sets a nav target, E scans, F lands,
// P pauses, M mutes, R restarts after an ending. No DOM outside the
// canvas and the window listeners it installs.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, consumed each frame
    this.mouse = { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, clickX: 0, clickY: 0 };
    this.canvas = canvas;
    this.onFirstGesture = null;

    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
      this.gesture();
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
      this.gesture();
    });
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    window.addEventListener("blur", () => this.keys.clear());
  }

  gesture() {
    if (this.onFirstGesture) {
      const cb = this.onFirstGesture;
      this.onFirstGesture = null;
      cb();
    }
  }

  // Thrust vector from held keys, -1..1 per axis.
  thrustVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) y -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) y += 1;
    return { x, y };
  }

  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  // Call once per frame after the game has read the inputs.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  // Convert a screen point to world coordinates for a given camera.
  // The canvas is letterboxed to its internal 1280x800 by CSS, so the
  // scale is the canvas backing size over its displayed size.
  screenToWorld(screenX, screenY, camera) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: screenX * scaleX + camera.x,
      y: screenY * scaleY + camera.y,
    };
  }
}
