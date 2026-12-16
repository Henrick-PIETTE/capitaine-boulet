/* Tous les sons sont synthétisés à la volée : aucun fichier audio n'est requis. */
(function () {
  'use strict';
  const PB = window.PB;

  class AudioManager {
    constructor() {
      this.context = null;
      this.master = null;
      this.muted = false;
      this.ambientStarted = false;
      this.lastBounce = 0;
    }

    unlock() {
      if (!this.context) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        this.context = new Context();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume();
      this.startOcean();
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.context) {
        this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.context.currentTime, 0.03);
      }
    }

    tone(frequency, duration, type, volume, endFrequency, delay) {
      if (!this.context || this.muted) return;
      const now = this.context.currentTime + (delay || 0);
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(Math.max(20, frequency), now);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.12, now + Math.min(0.015, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.03);
    }

    noise(duration, volume, cutoff, delay) {
      if (!this.context || this.muted) return;
      const now = this.context.currentTime + (delay || 0);
      const length = Math.ceil(this.context.sampleRate * duration);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff || 1200;
      gain.gain.setValueAtTime(volume || 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(now);
    }

    startOcean() {
      if (!this.context || this.ambientStarted) return;
      this.ambientStarted = true;
      const seconds = 4;
      const buffer = this.context.createBuffer(1, this.context.sampleRate * seconds, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < data.length; i++) {
        brown = (brown + 0.025 * (Math.random() * 2 - 1)) / 1.025;
        data[i] = brown * 3.2;
      }
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      const lfo = this.context.createOscillator();
      const lfoGain = this.context.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      gain.gain.value = 0.075;
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 0.035;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start();
      lfo.start();
    }

    wood() {
      if (!this.context || this.context.currentTime - this.lastBounce < 0.035) return;
      this.lastBounce = this.context.currentTime;
      this.tone(150, 0.07, 'triangle', 0.12, 90);
      this.noise(0.045, 0.04, 900);
    }
    metal() { this.tone(520, 0.11, 'square', 0.055, 270); this.tone(890, 0.06, 'sine', 0.05, 620); }
    explosion() { this.noise(0.65, 0.28, 750); this.tone(95, 0.45, 'sawtooth', 0.18, 32); }
    shoot() { this.noise(0.16, 0.15, 1100); this.tone(120, 0.18, 'square', 0.09, 45); }
    splash() { this.noise(0.38, 0.12, 1900); this.tone(180, 0.2, 'sine', 0.05, 65); }
    powerup() { [440, 660, 880].forEach((f, i) => this.tone(f, 0.14, 'sine', 0.09, f * 1.08, i * 0.07)); }
    coin() { this.tone(1050, 0.09, 'square', 0.07, 1450); this.tone(1560, 0.18, 'sine', 0.08, 1850, 0.07); }
    malus() { this.tone(280, 0.45, 'sawtooth', 0.09, 70); }
    loseLife() { this.noise(0.3, 0.18, 1000); this.tone(220, 0.65, 'sawtooth', 0.12, 48); }
    gull() { this.tone(980, 0.2, 'sawtooth', 0.025, 1350); this.tone(1200, 0.25, 'sawtooth', 0.022, 760, 0.18); }
    wave() { this.noise(0.8, 0.09, 750); }
    click() { this.tone(330, 0.06, 'triangle', 0.05, 220); }
    level() { [330, 440, 554, 660].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.07, f, i * 0.11)); }
    victory() { [262, 330, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.09, f * 1.01, i * 0.13)); }
    gameOver() { [220, 185, 147, 110].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.06, f * 0.8, i * 0.2)); }
  }

  PB.AudioManager = AudioManager;
}());
