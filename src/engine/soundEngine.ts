// Procedural Web Audio API sound effects & tropical marimba music engine

class TropicalSoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump(enabled: boolean) {
    if (!enabled) return;
    this.playTone(320, 0.16, 'triangle', 0.12, 620);
  }

  playDoubleJump(enabled: boolean) {
    if (!enabled) return;
    this.playTone(480, 0.18, 'sine', 0.12, 880);
  }

  playCollect(enabled: boolean) {
    if (!enabled) return;
    this.playTone(660, 0.1, 'sine', 0.12, 990);
    setTimeout(() => this.playTone(990, 0.14, 'triangle', 0.1, 1320), 60);
  }

  playHurt(enabled: boolean) {
    if (!enabled) return;
    this.playTone(220, 0.24, 'sawtooth', 0.09, 95);
  }

  playCheckpoint(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.1), idx * 75);
    });
  }

  playLevelWin(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'triangle', 0.12), idx * 95);
    });
  }

  playGameOver(enabled: boolean) {
    if (!enabled) return;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.25, 'sine', 0.11), idx * 140);
    });
  }

  playUiClick(enabled: boolean) {
    if (!enabled) return;
    this.playTone(540, 0.05, 'sine', 0.05, 620);
  }

  setMusicEnabled(enabled: boolean) {
    if (enabled && !this.musicPlaying) {
      this.musicPlaying = true;
      // Tropical pentatonic marimba groove
      const melody = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25];
      this.musicTimer = window.setInterval(() => {
        if (!this.musicPlaying) return;
        const note = melody[this.musicStep % melody.length];
        this.playTone(note, 0.22, 'sine', 0.045);
        if (this.musicStep % 4 === 0) {
          this.playTone(note / 2, 0.3, 'triangle', 0.03);
        }
        this.musicStep++;
      }, 280);
    } else if (!enabled && this.musicPlaying) {
      this.musicPlaying = false;
      if (this.musicTimer !== null) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }
}

export const soundEngine = new TropicalSoundEngine();
