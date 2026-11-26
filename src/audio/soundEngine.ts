/**
 * Procedural Web Audio synthesizer for Candy Casino (zero external audio files).
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    slideToFreq?: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(): void {
    const now = performance.now();
    if (now - this.lastStepTime < 260) return;
    this.lastStepTime = now;
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(135 * jitter, 0.055, 'triangle', 0.03, 70 * jitter);
  }

  public playClick(): void {
    this.playTone(540, 0.06, 'sine', 0.05, 760);
  }

  public playOpenBooth(): void {
    this.playTone(440, 0.11, 'triangle', 0.06, 554);
    this.playTone(659, 0.16, 'sine', 0.06, 880, 0.06);
  }

  public playCloseBooth(): void {
    this.playTone(520, 0.1, 'sine', 0.045, 340);
  }

  public playTick(pitchFactor = 1): void {
    this.playTone(720 * pitchFactor, 0.035, 'triangle', 0.045, 480 * pitchFactor);
  }

  public playDiceRattle(): void {
    for (let i = 0; i < 4; i++) {
      this.playTone(260 + Math.random() * 240, 0.045, 'square', 0.03, 180, i * 0.055);
    }
  }

  public playCardFlip(): void {
    this.playTone(480, 0.07, 'sine', 0.05, 680);
  }

  public playWin(big = false): void {
    const notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', big ? 0.09 : 0.07, undefined, idx * 0.075);
    });
  }

  public playLoss(): void {
    this.playTone(290, 0.16, 'triangle', 0.06, 220);
    this.playTone(210, 0.24, 'sine', 0.06, 150, 0.11);
  }

  public playDash(): void {
    this.playTone(260, 0.16, 'triangle', 0.065, 620);
    this.playTone(420, 0.12, 'sine', 0.04, 840, 0.03);
  }

  public playPickup(): void {
    this.playTone(740, 0.09, 'sine', 0.06, 988);
    this.playTone(1174, 0.14, 'triangle', 0.055, 1318, 0.05);
  }

  public playNpcGreet(): void {
    this.playTone(523, 0.08, 'sine', 0.045, 659);
    this.playTone(659, 0.11, 'triangle', 0.04, 784, 0.06);
  }

  public playTeleport(): void {
    this.playTone(330, 0.22, 'sine', 0.06, 990);
    this.playTone(660, 0.24, 'triangle', 0.05, 1320, 0.06);
  }
}

export const soundEngine = new SoundEngine();
