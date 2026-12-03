// audio.js — all sound is synthesized with WebAudio oscillators.
// No audio files, no network: bleeps, chimes and a soft thrust hum.
// Created lazily on the first user gesture (browsers demand it).

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.thrustOsc = null;
    this.thrustGain = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      // Thrust hum: a low sawtooth kept quiet until thrusting.
      this.thrustOsc = this.ctx.createOscillator();
      this.thrustOsc.type = "sawtooth";
      this.thrustOsc.frequency.value = 52;
      this.thrustGain = this.ctx.createGain();
      this.thrustGain.gain.value = 0;
      this.thrustOsc.connect(this.thrustGain);
      this.thrustGain.connect(this.ctx.destination);
      this.thrustOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  setThrust(on) {
    if (!this.ctx || !this.thrustGain) return;
    const target = on && !this.muted ? 0.045 : 0;
    this.thrustGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  // Short tone: frequency, seconds, waveform, volume.
  tone(freq, dur, type = "sine", vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  scanPing() {
    this.tone(880, 0.28, "sine", 0.1, 1320);
  }

  scanDone() {
    this.tone(523, 0.12, "triangle", 0.12);
    setTimeout(() => this.tone(784, 0.16, "triangle", 0.12), 110);
    setTimeout(() => this.tone(1046, 0.26, "triangle", 0.12), 220);
  }

  discovery() {
    // A little rising arpeggio when something is found.
    const notes = [392, 523, 659, 784];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, "triangle", 0.13), i * 95));
  }

  dock() {
    this.tone(330, 0.15, "square", 0.06, 220);
  }

  thud() {
    this.tone(90, 0.22, "sine", 0.2, 45);
  }

  error() {
    this.tone(180, 0.18, "square", 0.07, 120);
  }

  victory() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.4, "triangle", 0.12), i * 130));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.thrustGain) this.thrustGain.gain.value = 0;
    return this.muted;
  }
}
