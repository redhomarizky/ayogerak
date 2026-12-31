/**
 * KidsCheerAuraEngine (exported as ConcertAuraEngine for drop-in compatibility):
 * Gentle, joyful Web Audio API kids applause, playful marimba/chime sparkles,
 * and cheerful celebration pops (0 external audio files, kid-safe volume).
 */

export class ConcertAuraEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.autoTimer = null;
    this.enabled = true;
    this.running = false;
    this.onRoarVisual = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.36 : 0;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 1.5s soft noise buffer for gentle hand-claps
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * 1.5);
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    this.noiseBuffer = buf;
    return this.ctx;
  }

  start() {
    this.running = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Cheerful opening chime ("Bip bip! Ayo mulai!")
    setTimeout(() => {
      if (this.running) this.triggerRoar('hype');
    }, 180);
  }

  stop() {
    this.running = false;
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.36 : 0, now, 0.08);
    }
    return this.enabled;
  }

  toggle() {
    const next = this.setEnabled(!this.enabled);
    if (next && this.running) {
      this.triggerRoar('soft');
    }
    return next;
  }

  /**
   * Play a joyful kid-friendly chime + soft applause burst!
   * @param {'soft'|'hype'|'mega'} level
   */
  triggerRoar(level = 'hype') {
    if (!this.enabled || !this.running) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (typeof this.onRoarVisual === 'function') {
      this.onRoarVisual(level);
    }

    // Playful major-triad chime notes (C5 - E5 - G5 - C6)
    const notes = level === 'mega'
      ? [523.25, 659.25, 783.99, 1046.5]
      : level === 'hype'
        ? [523.25, 659.25, 783.99]
        : [587.33, 783.99];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(level === 'mega' ? 0.24 : 0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });

    // Gentle rhythmic hand claps on hype / mega
    if (this.noiseBuffer && level !== 'soft') {
      const claps = level === 'mega' ? 5 : 3;
      for (let c = 0; c < claps; c++) {
        const t = now + 0.08 + c * 0.18;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800 + (c % 2) * 350;
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);
        src.start(t, Math.random() * 0.4);
        src.stop(t + 0.11);
      }
    }
  }
}
