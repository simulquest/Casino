import { FootstepSurface, WorldAudioSnapshot, computeWorldAudioTargets } from './spatialMix';

export type { FootstepSurface, WorldAudioSnapshot };

interface ContinuousLoopNodes {
  masterGain: GainNode;
  // Car engine
  carOsc1: OscillatorNode;
  carOsc2: OscillatorNode;
  carFilter: BiquadFilterNode;
  carGain: GainNode;
  // Train chug & rumble
  trainOsc: OscillatorNode;
  trainNoiseFilter: BiquadFilterNode;
  trainChugLfo: OscillatorNode;
  trainChugDepth: GainNode;
  trainGain: GainNode;
  // Helicopter rotor chop
  heliThumpOsc: OscillatorNode;
  heliNoiseFilter: BiquadFilterNode;
  heliLfo: OscillatorNode;
  heliLfoDepth: GainNode;
  heliGain: GainNode;
  // Airplane prop / jet
  planeOsc1: OscillatorNode;
  planeOsc2: OscillatorNode;
  planeWindFilter: BiquadFilterNode;
  planeFilter: BiquadFilterNode;
  planeGain: GainNode;
  // Ski carving & wind hiss
  skiWindFilter: BiquadFilterNode;
  skiWindGain: GainNode;
}

/**
 * Procedural Web Audio synthesizer for Candy Casino (zero external audio files).
 * Supports casino UI/minigame SFX, surface-aware footsteps, NPC voice chatter,
 * and continuous spatialized vehicle/train/aircraft engine & rotor loops.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loops: ContinuousLoopNodes | null = null;
  private muted = false;
  private lastStepTime = 0;
  private lastDriftTime = 0;
  private lastRailClackTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && !this.loops) {
      this.ensureLoops(ctx);
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 2.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic PRNG for clean repeatable procedural noise
    let seed = 0x51a7b3cd;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private ensureLoops(ctx: AudioContext): ContinuousLoopNodes | null {
    if (this.loops) return this.loops;
    try {
      const noiseBuf = this.getNoiseBuffer(ctx);
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(1.0, now);
      masterGain.connect(ctx.destination);

      // 1) Car engine loop
      const carOsc1 = ctx.createOscillator();
      carOsc1.type = 'sawtooth';
      carOsc1.frequency.setValueAtTime(68, now);
      const carOsc2 = ctx.createOscillator();
      carOsc2.type = 'triangle';
      carOsc2.frequency.setValueAtTime(34, now);
      const carFilter = ctx.createBiquadFilter();
      carFilter.type = 'lowpass';
      carFilter.frequency.setValueAtTime(240, now);
      const carGain = ctx.createGain();
      carGain.gain.setValueAtTime(0, now);
      carOsc1.connect(carFilter);
      carOsc2.connect(carFilter);
      carFilter.connect(carGain);
      carGain.connect(masterGain);
      carOsc1.start(now);
      carOsc2.start(now);

      // 2) Train chug & steam rumble loop
      const trainOsc = ctx.createOscillator();
      trainOsc.type = 'triangle';
      trainOsc.frequency.setValueAtTime(52, now);
      const trainNoiseSrc = ctx.createBufferSource();
      trainNoiseSrc.buffer = noiseBuf;
      trainNoiseSrc.loop = true;
      const trainNoiseFilter = ctx.createBiquadFilter();
      trainNoiseFilter.type = 'bandpass';
      trainNoiseFilter.frequency.setValueAtTime(280, now);
      trainNoiseFilter.Q.setValueAtTime(1.4, now);
      const trainGain = ctx.createGain();
      trainGain.gain.setValueAtTime(0, now);
      const trainChugLfo = ctx.createOscillator();
      trainChugLfo.type = 'sine';
      trainChugLfo.frequency.setValueAtTime(4.2, now);
      const trainChugDepth = ctx.createGain();
      trainChugDepth.gain.setValueAtTime(0.01, now);
      trainOsc.connect(trainGain);
      trainNoiseSrc.connect(trainNoiseFilter);
      trainNoiseFilter.connect(trainGain);
      trainChugLfo.connect(trainChugDepth);
      trainChugDepth.connect(trainGain.gain);
      trainGain.connect(masterGain);
      trainOsc.start(now);
      trainNoiseSrc.start(now);
      trainChugLfo.start(now);

      // 3) Helicopter rotor blade chop loop
      const heliThumpOsc = ctx.createOscillator();
      heliThumpOsc.type = 'sine';
      heliThumpOsc.frequency.setValueAtTime(46, now);
      const heliNoiseSrc = ctx.createBufferSource();
      heliNoiseSrc.buffer = noiseBuf;
      heliNoiseSrc.loop = true;
      const heliNoiseFilter = ctx.createBiquadFilter();
      heliNoiseFilter.type = 'lowpass';
      heliNoiseFilter.frequency.setValueAtTime(340, now);
      const heliGain = ctx.createGain();
      heliGain.gain.setValueAtTime(0, now);
      const heliLfo = ctx.createOscillator();
      heliLfo.type = 'sine';
      heliLfo.frequency.setValueAtTime(10.5, now);
      const heliLfoDepth = ctx.createGain();
      heliLfoDepth.gain.setValueAtTime(0.015, now);
      heliThumpOsc.connect(heliGain);
      heliNoiseSrc.connect(heliNoiseFilter);
      heliNoiseFilter.connect(heliGain);
      heliLfo.connect(heliLfoDepth);
      heliLfoDepth.connect(heliGain.gain);
      heliGain.connect(masterGain);
      heliThumpOsc.start(now);
      heliNoiseSrc.start(now);
      heliLfo.start(now);

      // 4) Airplane propeller + wind rush loop
      const planeOsc1 = ctx.createOscillator();
      planeOsc1.type = 'sawtooth';
      planeOsc1.frequency.setValueAtTime(92, now);
      const planeOsc2 = ctx.createOscillator();
      planeOsc2.type = 'triangle';
      planeOsc2.frequency.setValueAtTime(138, now);
      const planeFilter = ctx.createBiquadFilter();
      planeFilter.type = 'lowpass';
      planeFilter.frequency.setValueAtTime(420, now);
      const planeWindSrc = ctx.createBufferSource();
      planeWindSrc.buffer = noiseBuf;
      planeWindSrc.loop = true;
      const planeWindFilter = ctx.createBiquadFilter();
      planeWindFilter.type = 'bandpass';
      planeWindFilter.frequency.setValueAtTime(520, now);
      planeWindFilter.Q.setValueAtTime(0.8, now);
      const planeGain = ctx.createGain();
      planeGain.gain.setValueAtTime(0, now);
      planeOsc1.connect(planeFilter);
      planeOsc2.connect(planeFilter);
      planeFilter.connect(planeGain);
      planeWindSrc.connect(planeWindFilter);
      planeWindFilter.connect(planeGain);
      planeGain.connect(masterGain);
      planeOsc1.start(now);
      planeOsc2.start(now);
      planeWindSrc.start(now);

      // 5) Ski carving / snow glide loop
      const skiWindSrc = ctx.createBufferSource();
      skiWindSrc.buffer = noiseBuf;
      skiWindSrc.loop = true;
      const skiWindFilter = ctx.createBiquadFilter();
      skiWindFilter.type = 'bandpass';
      skiWindFilter.frequency.setValueAtTime(720, now);
      skiWindFilter.Q.setValueAtTime(1.1, now);
      const skiWindGain = ctx.createGain();
      skiWindGain.gain.setValueAtTime(0, now);
      skiWindSrc.connect(skiWindFilter);
      skiWindFilter.connect(skiWindGain);
      skiWindGain.connect(masterGain);
      skiWindSrc.start(now);

      this.loops = {
        masterGain,
        carOsc1,
        carOsc2,
        carFilter,
        carGain,
        trainOsc,
        trainNoiseFilter,
        trainChugLfo,
        trainChugDepth,
        trainGain,
        heliThumpOsc,
        heliNoiseFilter,
        heliLfo,
        heliLfoDepth,
        heliGain,
        planeOsc1,
        planeOsc2,
        planeWindFilter,
        planeFilter,
        planeGain,
        skiWindFilter,
        skiWindGain,
      };
      return this.loops;
    } catch {
      return null;
    }
  }

  public silenceLoops(): void {
    if (!this.ctx || !this.loops) return;
    const now = this.ctx.currentTime;
    const l = this.loops;
    l.carGain.gain.setTargetAtTime(0, now, 0.04);
    l.trainGain.gain.setTargetAtTime(0, now, 0.04);
    l.trainChugDepth.gain.setTargetAtTime(0, now, 0.04);
    l.heliGain.gain.setTargetAtTime(0, now, 0.04);
    l.heliLfoDepth.gain.setTargetAtTime(0, now, 0.04);
    l.planeGain.gain.setTargetAtTime(0, now, 0.04);
    l.skiWindGain.gain.setTargetAtTime(0, now, 0.04);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.silenceLoops();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Updates all continuous vehicle/train/aircraft/ski loops and throttled wheel/drift clacks.
   */
  public updateWorldAudio(snapshot: WorldAudioSnapshot): void {
    if (this.muted || !snapshot.playing) {
      this.silenceLoops();
      return;
    }
    const ctx = this.ctx;
    // Do not auto-create AudioContext outside user interaction; start updating once unlocked
    if (!ctx || ctx.state !== 'running') return;
    const loops = this.ensureLoops(ctx);
    if (!loops) return;

    const targets = computeWorldAudioTargets(snapshot);
    const now = ctx.currentTime;
    const tc = 0.08;

    // Car engine
    loops.carGain.gain.setTargetAtTime(targets.carGain, now, tc);
    loops.carOsc1.frequency.setTargetAtTime(targets.carFreq, now, tc);
    loops.carOsc2.frequency.setTargetAtTime(targets.carFreq * 0.5, now, tc);
    loops.carFilter.frequency.setTargetAtTime(180 + targets.carFreq * 2.2, now, tc);

    // Drift tire screech one-shots while sliding
    if (snapshot.playerCar.driving && snapshot.playerCar.drifting) {
      const ms = performance.now();
      if (ms - this.lastDriftTime > 170) {
        this.lastDriftTime = ms;
        this.playFilteredNoise(0.11, 1450, 0.028, 3.2);
      }
    }

    // Train chug & rhythmic rail clack
    loops.trainGain.gain.setTargetAtTime(targets.trainGain, now, tc);
    loops.trainOsc.frequency.setTargetAtTime(targets.trainFreq, now, tc);
    loops.trainChugLfo.frequency.setTargetAtTime(snapshot.train.speed > 0.5 ? 2.5 + snapshot.train.speed * 0.28 : 1.4, now, tc);
    loops.trainChugDepth.gain.setTargetAtTime(targets.trainGain * 0.42, now, tc);
    if (targets.trainGain > 0.015 && snapshot.train.speed > 2.5) {
      const ms = performance.now();
      const clackInterval = Math.max(260, 760 - snapshot.train.speed * 32);
      if (ms - this.lastRailClackTime > clackInterval) {
        this.lastRailClackTime = ms;
        this.playTone(112, 0.04, 'triangle', Math.min(0.032, targets.trainGain * 0.52), 78);
      }
    }

    // Helicopter rotor chop
    loops.heliGain.gain.setTargetAtTime(targets.heliGain, now, tc);
    loops.heliLfo.frequency.setTargetAtTime(targets.heliLfoFreq, now, tc);
    loops.heliLfoDepth.gain.setTargetAtTime(targets.heliGain * 0.56, now, tc);
    loops.heliThumpOsc.frequency.setTargetAtTime(34 + targets.heliLfoFreq * 1.4, now, tc);

    // Airplane prop/jet
    loops.planeGain.gain.setTargetAtTime(targets.planeGain, now, tc);
    loops.planeOsc1.frequency.setTargetAtTime(targets.planeFreq, now, tc);
    loops.planeOsc2.frequency.setTargetAtTime(targets.planeFreq * 1.49, now, tc);
    loops.planeFilter.frequency.setTargetAtTime(240 + targets.planeFreq * 3.1, now, tc);
    loops.planeWindFilter.frequency.setTargetAtTime(420 + targets.planeFreq * 2.4, now, tc);

    // Ski carving wind/snow hiss
    loops.skiWindGain.gain.setTargetAtTime(targets.skiWindGain, now, tc);
    loops.skiWindFilter.frequency.setTargetAtTime(targets.skiWindFreq, now, tc);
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

  private playFilteredNoise(
    duration: number,
    centerFreq: number,
    gainPeak = 0.04,
    q = 1.2,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(q, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.8, duration + 0.02);
    src.stop(now + duration + 0.03);
  }

  public playFootstep(surface: FootstepSurface = 'indoor', sprint = false): void {
    const now = performance.now();
    const interval = sprint ? 185 : 255;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    const jitter = 0.9 + Math.random() * 0.2;

    if (surface === 'snow') {
      // Deep soft snow crunch
      this.playFilteredNoise(0.075, 1150 * jitter, 0.036, 0.85, 'bandpass');
      this.playTone(96 * jitter, 0.045, 'triangle', 0.022, 62 * jitter);
    } else if (surface === 'ice') {
      // Crisp ice skate blade glide
      this.playFilteredNoise(0.11, 2800 * jitter, 0.03, 2.2, 'highpass');
      this.playTone(420 * jitter, 0.06, 'sine', 0.016, 540 * jitter);
    } else if (surface === 'ski') {
      // Ski slide scrape
      this.playFilteredNoise(0.1, 1650 * jitter, 0.032, 1.3, 'bandpass');
    } else if (surface === 'asphalt') {
      // Firm city street shoe tap
      this.playTone(155 * jitter, 0.048, 'triangle', 0.032, 78 * jitter);
      this.playFilteredNoise(0.032, 800 * jitter, 0.014, 1.0, 'bandpass');
    } else {
      // Marble casino palace heel/shoe click
      this.playTone(185 * jitter, 0.052, 'triangle', 0.03, 92 * jitter);
    }
  }

  /** Expressive multi-syllable NPC voice chatter cadence triggered on talk & line advance. */
  public playNpcVoiceLine(npcId: string, lineIndex = 0): void {
    let hash = 0;
    for (let i = 0; i < npcId.length; i++) {
      hash = (hash * 31 + npcId.charCodeAt(i)) >>> 0;
    }
    const basePitch = 280 + (hash % 7) * 38;
    const syllables = 4 + ((hash + lineIndex) % 3);
    for (let s = 0; s < syllables; s++) {
      const stepOffset = ((hash >> (s * 2)) + lineIndex * 3 + s) % 5;
      const freq = basePitch * (1 + stepOffset * 0.075);
      const wave: OscillatorType = hash % 2 === 0 ? 'triangle' : 'sine';
      this.playTone(freq, 0.065, wave, 0.038, freq * (s % 2 === 0 ? 1.12 : 0.91), s * 0.068);
    }
  }

  public playTrainWhistle(distanceGain = 1): void {
    if (distanceGain <= 0.05) return;
    const g = Math.min(1, distanceGain);
    this.playTone(587.33, 0.24, 'triangle', 0.052 * g, 592);
    this.playTone(739.99, 0.26, 'sine', 0.042 * g, 744, 0.02);
    this.playTone(587.33, 0.34, 'triangle', 0.055 * g, 575, 0.26);
    this.playTone(739.99, 0.34, 'sine', 0.044 * g, 725, 0.28);
  }

  public playTrainBell(distanceGain = 1): void {
    if (distanceGain <= 0.05) return;
    const g = Math.min(1, distanceGain);
    this.playTone(1174.66, 0.22, 'sine', 0.048 * g);
    this.playTone(1567.98, 0.28, 'sine', 0.036 * g, undefined, 0.12);
  }

  public playCarHorn(): void {
    this.playTone(392, 0.14, 'sawtooth', 0.042);
    this.playTone(493.88, 0.14, 'sawtooth', 0.036);
  }

  public playCarBoostIgnite(): void {
    this.playTone(140, 0.22, 'sawtooth', 0.055, 420);
    this.playFilteredNoise(0.24, 900, 0.045, 0.9);
  }

  public playAircraftTouchdown(): void {
    this.playTone(180, 0.09, 'triangle', 0.045, 95);
    this.playFilteredNoise(0.11, 2100, 0.04, 1.8);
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

  private bgmPlaying = false;
  private bgmTimer: number | null = null;

  public startBgm(): void {
    if (this.bgmPlaying || this.muted) return;
    this.bgmPlaying = true;
    const chordProgression = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ];
    let chordIdx = 0;

    const playChord = () => {
      if (!this.bgmPlaying || this.muted) return;
      const chord = chordProgression[chordIdx % chordProgression.length];
      chordIdx++;
      chord.forEach((freq, i) => {
        this.playTone(freq * 0.5, 3.2, i === 0 ? 'sine' : 'triangle', 0.015, undefined, i * 0.1);
      });
      this.bgmTimer = window.setTimeout(playChord, 3500);
    };

    playChord();
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playNpcMurmur(npcId: string): void {
    if (this.muted) return;
    let hash = 0;
    for (let i = 0; i < npcId.length; i++) {
      hash = (hash * 31 + npcId.charCodeAt(i)) >>> 0;
    }
    const baseFreq = 220 + (hash % 5) * 45;
    this.playTone(baseFreq, 0.12, 'sine', 0.018, baseFreq * 1.08);
    this.playTone(baseFreq * 1.25, 0.1, 'triangle', 0.014, baseFreq * 1.15, 0.08);
  }
}

export const soundEngine = new SoundEngine();
