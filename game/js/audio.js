// Vela Drift — sound.
// Every sound is synthesized with WebAudio: no audio files, no
// network, nothing to load. The engine hums, the scanner pings, and
// every find lands with a chime. M mutes it all.

/** The sound board. Created once; the context starts on first use. */
export function createAudio() {
  const board = {
    ctx: null,
    master: null,
    thrustNodes: null,
    muted: false,
    ensure() {
      if (board.ctx) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        board.ctx = new AudioContext();
        board.master = board.ctx.createGain();
        board.master.gain.value = 0.32;
        board.master.connect(board.ctx.destination);
      } catch {
        board.ctx = null;
      }
    },
    resume() {
      board.ensure();
      if (board.ctx && board.ctx.state === 'suspended') board.ctx.resume();
    },
    setMuted(muted) {
      board.muted = muted;
      if (board.master) board.master.gain.value = muted ? 0 : 0.32;
    },
  };
  return board;
}

/** A short tone with a slide and a fade. The one building block. */
function tone(board, frequency, endFrequency, duration, type, volume) {
  if (!board.ctx || board.muted) return;
  const now = board.ctx.currentTime;
  const oscillator = board.ctx.createOscillator();
  const gain = board.ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(board.master);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

/** The scan ping: a bright two-note answer. */
export function playScan(board) {
  tone(board, 880, 880, 0.12, 'sine', 0.25);
  setTimeout(() => tone(board, 1318, 1318, 0.22, 'sine', 0.22), 110);
}

/** The find chime: three notes climbing, for ore and artifacts. */
export function playFind(board) {
  tone(board, 523, 523, 0.14, 'triangle', 0.28);
  setTimeout(() => tone(board, 659, 659, 0.14, 'triangle', 0.28), 120);
  setTimeout(() => tone(board, 784, 784, 0.3, 'triangle', 0.3), 240);
}

/** The dock clunk: a low thunk that says "home". */
export function playDock(board) {
  tone(board, 180, 90, 0.25, 'square', 0.18);
  setTimeout(() => tone(board, 320, 320, 0.12, 'sine', 0.2), 180);
}

/** The UI click: a soft tick for the overlay buttons. */
export function playClick(board) {
  tone(board, 660, 520, 0.06, 'sine', 0.16);
}

/** The alarm: two dull thuds for a rock hit or the star's burn. */
export function playAlarm(board) {
  tone(board, 140, 110, 0.2, 'sawtooth', 0.22);
  setTimeout(() => tone(board, 140, 110, 0.2, 'sawtooth', 0.22), 200);
}

/** The win fanfare: a slow major climb. */
export function playWin(board) {
  [523, 659, 784, 1046].forEach((note, i) => {
    setTimeout(() => tone(board, note, note, 0.4, 'triangle', 0.3), i * 170);
  });
}

/** Start the engine hum while thrusting; stop it when the burn ends. */
export function setThrustHum(board, on) {
  if (!board.ctx) return;
  if (on && !board.thrustNodes) {
    const bufferSize = board.ctx.sampleRate * 1;
    const buffer = board.ctx.createBuffer(1, bufferSize, board.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = board.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = board.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = board.ctx.createGain();
    gain.gain.value = board.muted ? 0 : 0.1;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(board.master);
    source.start();
    board.thrustNodes = { source, gain };
  } else if (!on && board.thrustNodes) {
    try {
      board.thrustNodes.source.stop();
    } catch {
      // Already stopped; nothing to do.
    }
    board.thrustNodes = null;
  }
}
