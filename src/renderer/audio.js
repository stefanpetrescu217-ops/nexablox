class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ freq = 440, endFreq = null, duration = 0.14, type = 'sine', volume = 0.18, delay = 0 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  playJump() {
    this.tone({ freq: 210, endFreq: 520, duration: 0.16, type: 'triangle', volume: 0.15 });
  }

  playBounce() {
    this.tone({ freq: 180, endFreq: 760, duration: 0.28, type: 'sine', volume: 0.2 });
  }

  playShoot() {
    // Punchy sniper rifle crack + bolt echo
    this.tone({ freq: 220, endFreq: 48, duration: 0.22, type: 'sawtooth', volume: 0.24 });
    this.tone({ freq: 1100, endFreq: 180, duration: 0.14, type: 'triangle', volume: 0.16 });
    this.tone({ freq: 520, endFreq: 680, duration: 0.08, type: 'sine', volume: 0.08, delay: 0.22 });
  }

  playHit() {
    this.tone({ freq: 240, endFreq: 90, duration: 0.1, type: 'square', volume: 0.14 });
  }

  playElim() {
    this.tone({ freq: 523, duration: 0.1, type: 'triangle', volume: 0.18, delay: 0 });
    this.tone({ freq: 659, duration: 0.1, type: 'triangle', volume: 0.18, delay: 0.08 });
    this.tone({ freq: 784, duration: 0.22, type: 'triangle', volume: 0.2, delay: 0.16 });
  }

  playCoin() {
    this.tone({ freq: 880, duration: 0.08, type: 'sine', volume: 0.15, delay: 0 });
    this.tone({ freq: 1320, duration: 0.18, type: 'sine', volume: 0.16, delay: 0.07 });
  }

  playHazard() {
    this.tone({ freq: 160, endFreq: 65, duration: 0.26, type: 'sawtooth', volume: 0.16 });
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone({ freq: f, duration: 0.2, type: 'triangle', volume: 0.18, delay: i * 0.09 });
    });
  }
}

export const sound = new SoundEngine();
