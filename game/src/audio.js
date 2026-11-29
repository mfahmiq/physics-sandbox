// audio.js — every sound is synthesized with WebAudio, so the game ships
// no audio files at all. A crack is filtered noise, a thud is a low sine
// drop, a boom is noise through a lowpass that falls away, and the win
// jingle is three little triangle notes.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  tone(freqA, freqB, dur, type = 'sine', gain = 0.15) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  noise(dur, filterFreq, gain = 0.25, type = 'lowpass') {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + dur);
  }

  crack() { this.noise(0.09, 2400, 0.22, 'bandpass'); }
  thud() { this.tone(140, 55, 0.16, 'sine', 0.22); this.noise(0.08, 400, 0.12); }
  snap() { this.noise(0.14, 1800, 0.3, 'bandpass'); this.tone(320, 90, 0.12, 'square', 0.06); }
  boom() { this.noise(0.7, 900, 0.5); this.tone(90, 30, 0.6, 'sine', 0.4); }
  click() { this.tone(700, 500, 0.05, 'square', 0.05); }
  place() { this.tone(420, 300, 0.07, 'triangle', 0.1); }
  win() {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.22, 'triangle', 0.14), i * 130);
    });
  }
  lose() { this.tone(220, 110, 0.5, 'sawtooth', 0.08); }
}
