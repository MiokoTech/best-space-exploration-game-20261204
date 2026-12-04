// Vela Drift — boot and loop.
// Wires the modules together: the canvas, the input, the HUD in the
// page, the overlays, and the frame loop. This file knows the whole
// game exists; the details live in the other modules.

import { TUNING, PLANETS, DERELICTS } from './config.js';
import { createState, addLog, flashMessage, formatClock, nearestInteractable, computeScore } from './state.js';
import { updateShip } from './ship.js';
import { updateWorld, tryScan, tryInteract, tryTug } from './world.js';
import { createInput, endFrameInput, clickToTarget } from './input.js';
import { createView, render } from './render.js';
import { createAudio, playScan, playFind, playDock, playAlarm, playWin, playClick, setThrustHum } from './audio.js';
import { applyDemo } from './shots.js';

const canvas = document.getElementById('game');
const view = createView(canvas);
const input = createInput(canvas);
const audio = createAudio();
const state = createState();

// The demo scenes come from the URL (?demo=1..4) and stage the shots.
const demoParam = Number(new URLSearchParams(window.location.search).get('demo') || 0);
if (demoParam >= 1 && demoParam <= 4) {
  applyDemo(state, demoParam);
} else {
  addLog(state, 'Survey ship SS Kestrel, Aurel Reach. Eight worlds, five artifacts. Fly safe.');
}

// ---- HUD: the page's own elements, synced every frame ----

const hud = {
  fuel: document.getElementById('hud-fuel'),
  fuelBar: document.getElementById('hud-fuel-bar'),
  hull: document.getElementById('hud-hull'),
  hullBar: document.getElementById('hud-hull-bar'),
  ore: document.getElementById('hud-ore'),
  credits: document.getElementById('hud-credits'),
  artifacts: document.getElementById('hud-artifacts'),
  surveyed: document.getElementById('hud-surveyed'),
  clock: document.getElementById('hud-clock'),
  message: document.getElementById('hud-message'),
  log: document.getElementById('hud-log'),
  nav: document.getElementById('hud-nav'),
};

const overlays = {
  title: document.getElementById('overlay-title'),
  pause: document.getElementById('overlay-pause'),
  won: document.getElementById('overlay-won'),
  lost: document.getElementById('overlay-lost'),
  wonStats: document.getElementById('won-stats'),
  lostReason: document.getElementById('lost-reason'),
  lostStats: document.getElementById('lost-stats'),
};

let lastLogLength = 0;

function syncHud() {
  hud.fuel.textContent = Math.round(state.fuel);
  hud.fuelBar.style.width = Math.max(0, state.fuel) + '%';
  hud.fuelBar.classList.toggle('low', state.fuel < 25);
  hud.hull.textContent = Math.round(state.hull);
  hud.hullBar.style.width = Math.max(0, state.hull) + '%';
  hud.hullBar.classList.toggle('low', state.hull < 30);
  hud.ore.textContent = state.ore;
  hud.credits.textContent = state.credits;
  hud.artifacts.textContent = state.artifacts.length + '/' + TUNING.winArtifacts;
  hud.surveyed.textContent = state.surveyed.size + '/' + TUNING.winSurveys;
  hud.clock.textContent = formatClock(state.time);
  hud.message.textContent = state.time < state.messageUntil ? state.message : '';
  hud.nav.textContent = state.navTarget ? '▸ ' + state.navTarget.label : '';

  if (state.log.length !== lastLogLength) {
    lastLogLength = state.log.length;
    hud.log.innerHTML = state.log
      .slice(-8)
      .map((entry) => `<div><span class="log-time">${entry.time}</span> ${escapeHtml(entry.text)}</div>`)
      .join('');
    hud.log.scrollTop = hud.log.scrollHeight;
  }
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function showOnly(name) {
  for (const [key, element] of Object.entries(overlays)) {
    if (key.endsWith('Stats') || key.endsWith('Reason')) continue;
    element.classList.toggle('hidden', key !== name);
  }
}

// ---- Actions: one key, one job ----

function handleActions() {
  if (input.pressed.has('KeyE')) {
    const result = tryScan(state);
    if (result === 'scanned') playScan(audio);
  }
  if (input.pressed.has('KeyF')) {
    const before = state.artifacts.length + state.ore;
    const result = tryInteract(state);
    if (result === 'boarded' || result === 'landed') playFind(audio);
    if (result === 'docked') playDock(audio);
    if (result === 'landed' && state.artifacts.length + state.ore > before) playFind(audio);
  }
  if (input.pressed.has('KeyT')) {
    tryTug(state);
  }
  if (input.pressed.has('KeyM')) {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    flashMessage(state, state.muted ? 'Sound off.' : 'Sound on.', 2);
  }
  if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      showOnly('pause');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      showOnly(null);
    }
  }
  if (input.pressed.has('KeyR')) {
    restartMission();
  }
  if (input.clicked) {
    audio.resume();
    const label = clickToTarget(state, view, input.clicked);
    flashMessage(state, 'Course plotted: ' + label, 2);
  }
}

function restartMission() {
  const fresh = createState();
  fresh.phase = 'playing';
  Object.assign(state, fresh);
  state.ship.thrusting = false;
  addLog(state, 'New mission. The Reach is waiting.');
  showOnly(null);
  syncHud();
}

function startMission() {
  state.phase = 'playing';
  audio.resume();
  showOnly(null);
}

// Buttons on the overlays.
document.getElementById('btn-launch').addEventListener('click', () => {
  playClick(audio);
  startMission();
});
document.getElementById('btn-resume').addEventListener('click', () => {
  playClick(audio);
  state.phase = 'playing';
  showOnly(null);
});
document.getElementById('btn-again').addEventListener('click', () => {
  playClick(audio);
  restartMission();
});
document.getElementById('btn-retry').addEventListener('click', () => {
  playClick(audio);
  restartMission();
});
// Leaving the tab pauses the mission: the Reach waits, the fuel does not burn.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.phase === 'playing') {
    state.phase = 'paused';
    showOnly('pause');
  }
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && state.phase === 'title') startMission();
  if (event.code === 'Enter' && (state.phase === 'won' || state.phase === 'lost')) restartMission();
});

// ---- The frame loop ----

let lastTime = performance.now();
let shownEnd = '';

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  // The camera trails the ship smoothly.
  const ship = state.ship;
  state.camera.x += (ship.x - state.camera.x) * Math.min(1, dt * 4);
  state.camera.y += (ship.y - state.camera.y) * Math.min(1, dt * 4);

  if (state.phase === 'playing') {
    state.time += dt;
    updateShip(state, input.keys, dt);
    updateWorld(state, dt);
    handleActions();
    setThrustHum(audio, ship.thrusting);
    updateHint();

    if (state.phase === 'won' && shownEnd !== 'won') {
      shownEnd = 'won';
      overlays.wonStats.textContent =
        'Score ' + state.score + ' · ' + formatClock(state.winTime) + ' · ' +
        Math.round(state.stats.distanceFlown) + ' units flown · ' +
        state.stats.rocksHit + ' rock hits';
      playWin(audio);
      showOnly('won');
    }
    if (state.phase === 'lost' && shownEnd !== 'lost') {
      shownEnd = 'lost';
      overlays.lostReason.textContent = state.lostReason;
      overlays.lostStats.textContent =
        'Surveyed ' + state.surveyed.size + '/8 · Artifacts ' + state.artifacts.length + '/5 · ' +
        formatClock(state.time);
      playAlarm(audio);
      showOnly('lost');
    }
  } else if (state.phase === 'demo') {
    // The showcase frame: the ship holds still, the sky keeps moving.
    ship.thrusting = true;
  }

  // The demo scenes keep their pre-filled log on screen.
  syncHud();
  render(view, state, time);
  endFrameInput(input);
  requestAnimationFrame(frame);
}

/** The context hint: what the nearest thing offers, right now. */
function updateHint() {
  if (state.time < state.messageUntil) return;
  const near = nearestInteractable(state);
  if (!near) return;
  const { kind, target, distance } = near;
  if (kind === 'planet') {
    if (target.id === 'orbital') {
      if (distance < TUNING.dockRange + target.radius) {
        state.message = 'Press F to dock at Aurel Orbital — refuel, repair, sell ore.';
      }
    } else if (distance < TUNING.scanRange + target.radius) {
      state.message = state.surveyed.has(target.id)
        ? 'Press F to land on ' + target.name + ' and mine it.'
        : 'Press E to scan ' + target.name + ' — then F to land.';
    } else if (distance < 700) {
      state.message = target.name + ' ahead — ' + Math.round(distance) + ' units.';
    }
  } else if (kind === 'derelict' && distance < TUNING.boardRange) {
    state.message = 'Press F to board the ' + target.name + ' and take its artifact.';
  }
  state.messageUntil = state.time + 0.5;
}

window.addEventListener('resize', () => view.resize());
showOnly('title');
if (state.phase === 'demo') showOnly(null);
syncHud();
requestAnimationFrame(frame);
