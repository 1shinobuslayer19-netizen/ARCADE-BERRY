// Gentle Web Audio API pentatonic synthesizer for Japanese rural pixel-art ambience & SFX

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private noteIndex = 0;

  // Yo / Hirajoshi inspired warm pentatonic frequencies (D4, E4, G4, A4, B4, D5, E5, G5)
  private readonly melodyNotes = [
    293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 246.94,
    293.66, 392.0, 440.0, 587.33, 493.88, 440.0, 392.0, 329.63,
  ];

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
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

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopMusic();
    } else if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private romanticMode = false;

  // Romantic major-7th / warm music box melody for the finale, letter & proposal
  private readonly romanticNotes = [
    392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 440.0,
    392.0, 493.88, 659.25, 783.99, 739.99, 659.25, 587.33, 493.88,
  ];

  public startMusic(romantic = false): void {
    this.romanticMode = romantic;
    if (this.muted || !this.musicEnabled) return;
    if (this.musicTimer !== null) return;
    this.ensureContext();
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const notes = this.romanticMode ? this.romanticNotes : this.melodyNotes;
      const freq = notes[this.noteIndex % notes.length];
      this.noteIndex += 1;
      if (this.romanticMode) {
        this.playTone(freq, 0.58, 'sine', 0.036, 0.05);
        if (this.noteIndex % 4 === 1) {
          this.playTone(196.0, 1.1, 'sine', 0.024, 0.1);
        }
      } else {
        this.playTone(freq, 0.38, 'triangle', 0.032, 0.04);
        if (this.noteIndex % 4 === 1) {
          this.playTone(146.83, 0.7, 'sine', 0.025, 0.08);
        }
      }
    }, 520);
  }

  public setRomanticMusic(romantic: boolean): void {
    this.romanticMode = romantic;
    if (!this.muted && this.musicTimer === null) {
      this.startMusic(romantic);
    }
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack = 0.01,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSlash(): void {
    this.playTone(440, 0.11, 'triangle', 0.08, 0.005, 160);
  }

  public playHitEnemy(): void {
    this.playTone(210, 0.12, 'square', 0.06, 0.005, 95);
  }

  public playPlayerHurt(): void {
    this.playTone(175, 0.22, 'sawtooth', 0.07, 0.008, 85);
  }

  public playPickup(): void {
    this.playTone(587.33, 0.12, 'triangle', 0.08, 0.01);
    setTimeout(() => this.playTone(880, 0.18, 'triangle', 0.08, 0.01), 70);
  }

  public playHeal(): void {
    this.playTone(440, 0.14, 'sine', 0.08, 0.01);
    setTimeout(() => this.playTone(554.37, 0.14, 'sine', 0.08, 0.01), 80);
    setTimeout(() => this.playTone(659.25, 0.22, 'sine', 0.08, 0.01), 160);
  }

  public playLantern(): void {
    this.playTone(523.25, 0.18, 'sine', 0.07, 0.01, 659.25);
    setTimeout(() => this.playTone(783.99, 0.28, 'sine', 0.06, 0.02), 90);
  }

  public playDialogueBlip(): void {
    this.playTone(520 + Math.random() * 80, 0.045, 'square', 0.025, 0.004);
  }

  public playShieldBlock(): void {
    this.playTone(760, 0.08, 'square', 0.075, 0.004, 520);
    setTimeout(() => this.playTone(1040, 0.12, 'triangle', 0.06, 0.005), 35);
  }

  public playDash(): void {
    this.playTone(320, 0.14, 'triangle', 0.06, 0.005, 620);
  }

  public playBossPhase(): void {
    this.playTone(180, 0.25, 'sawtooth', 0.07, 0.01, 110);
    setTimeout(() => this.playTone(260, 0.3, 'triangle', 0.07, 0.01, 150), 120);
  }

  public playFireball(): void {
    this.playTone(520, 0.16, 'sawtooth', 0.055, 0.008, 220);
    this.playTone(680, 0.12, 'triangle', 0.05, 0.005, 340);
  }

  public playFireExplosion(): void {
    this.playTone(160, 0.22, 'sawtooth', 0.08, 0.006, 55);
    setTimeout(() => this.playTone(240, 0.15, 'square', 0.045, 0.004, 80), 40);
  }

  public playPortalEnter(): void {
    const notes = [440, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.24, 'sine', 0.07, 0.01), i * 85);
    });
  }

  public playHeartPieceFanfare(): void {
    const notes = [392.0, 440.0, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, idx === notes.length - 1 ? 0.65 : 0.2, 'triangle', 0.1, 0.015);
      }, idx * 110);
    });
  }

  public playEnvelopeOpen(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.35, 'sine', 0.075, 0.02), idx * 95);
    });
  }

  public playProposalYesFanfare(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, idx === notes.length - 1 ? 1.1 : 0.32, 'sine', 0.09, 0.02);
      }, idx * 115);
    });
  }
}

export const sound = new SoundEngine();
