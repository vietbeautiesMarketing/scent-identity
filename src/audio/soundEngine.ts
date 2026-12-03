interface JazzBar {
  bass: number[]; // 4 beats MIDI notes
  chord: number[]; // Warm Rhodes voicing MIDI notes
  melody?: (number | null)[]; // 8 eighth-note slots (swing feel)
}

// 8-bar Cozy Café Jazz progression at 76 BPM: Dm9 -> G13 -> Cmaj9 -> Am9 -> Fmaj9 -> Em7 -> Dm9 -> G9
const JAZZ_PROGRESSION: JazzBar[] = [
  {
    bass: [38, 45, 41, 45], // D2 - A2 - F2 - A2
    chord: [53, 57, 60, 64], // F3 A3 C4 E4
    melody: [69, null, 72, null, 74, null, null, 72],
  },
  {
    bass: [43, 47, 50, 47], // G2 - B2 - D3 - B2
    chord: [53, 57, 59, 64], // F3 A3 B3 E4
    melody: [71, null, null, 69, 67, null, null, null],
  },
  {
    bass: [36, 43, 40, 43], // C2 - G2 - E2 - G2
    chord: [52, 55, 59, 62], // E3 G3 B3 D4
    melody: [67, null, 71, 72, null, 76, null, null],
  },
  {
    bass: [45, 48, 52, 48], // A2 - C3 - E3 - C3
    chord: [55, 59, 60, 64], // G3 B3 C4 E4
    melody: [null, null, 74, null, 72, null, 69, null],
  },
  {
    bass: [41, 45, 48, 45], // F2 - A2 - C3 - A2
    chord: [52, 57, 60, 64], // E3 A3 C4 E4
    melody: [72, null, null, 74, 76, null, 72, null],
  },
  {
    bass: [40, 43, 47, 43], // E2 - G2 - B2 - G2
    chord: [55, 59, 62, 67], // G3 B3 D4 G4
    melody: [71, null, 74, null, null, 71, null, 67],
  },
  {
    bass: [38, 41, 45, 48], // D2 - F2 - A2 - C3
    chord: [53, 57, 60, 64], // F3 A3 C4 E4
    melody: [69, null, 72, null, 76, null, 74, null],
  },
  {
    bass: [43, 50, 47, 45], // G2 - D3 - B2 - A2
    chord: [53, 57, 59, 62], // F3 A3 B3 D4
    melody: [null, 71, null, 69, 67, null, null, 64],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.45;
  private isJazzRunning = false;
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextEighthTime = 0;
  private currentStep = 0; // 0..63 (8 bars * 8 eighth-notes)
  private lastFootstepMs = 0;
  private lastChatPopMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.42 : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.9 : 0;
      this.sfxGain.connect(this.ctx.destination);

      // Reusable gentle noise buffer for brushed jazz ride/hi-hat
      const length = Math.floor(this.ctx.sampleRate * 0.15);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getSfxDest(): { ctx: AudioContext; dest: AudioNode } | null {
    if (!this.sfxEnabled) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    return { ctx, dest: this.sfxGain };
  }

  unlockAndStart() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicEnabled && !this.isJazzRunning) {
      this.startJazzMusic();
    }
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        enabled ? this.musicVolume * 0.42 : 0,
        ctx.currentTime,
        0.18
      );
    }
    if (enabled && !this.isJazzRunning) {
      this.startJazzMusic();
    } else if (!enabled && this.isJazzRunning) {
      this.stopJazzMusic();
    }
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.9 : 0, this.ctx.currentTime, 0.05);
    }
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.musicGain && this.musicEnabled) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.42, this.ctx.currentTime, 0.08);
    }
  }

  /** Backward-compatible helper */
  setMuted(muted: boolean) {
    this.setMusicEnabled(!muted);
    this.setSfxEnabled(!muted);
  }

  startJazzMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicEnabled || this.isJazzRunning) return;

    this.isJazzRunning = true;
    this.nextEighthTime = ctx.currentTime + 0.08;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.42, ctx.currentTime, 0.4);
    }

    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => this.scheduleJazzAhead(), 90);
  }

  stopJazzMusic() {
    this.isJazzRunning = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private scheduleJazzAhead() {
    if (!this.ctx || !this.musicGain || !this.musicEnabled) return;
    if (this.ctx.state === 'suspended') return;

    const eighthDur = 60 / 76 / 2; // 76 BPM cozy slow café jazz
    const lookahead = 0.25;

    while (this.nextEighthTime < this.ctx.currentTime + lookahead) {
      const barIdx = Math.floor(this.currentStep / 8) % JAZZ_PROGRESSION.length;
      const stepInBar = this.currentStep % 8;
      const bar = JAZZ_PROGRESSION[barIdx];

      // Gentle swing offset on off-beat eighth notes
      const swingOffset = stepInBar % 2 === 1 ? eighthDur * 0.14 : 0;
      const playTime = this.nextEighthTime + swingOffset;

      // 1) Walking upright bass on quarter beats (steps 0, 2, 4, 6)
      if (stepInBar % 2 === 0) {
        const beatIdx = stepInBar / 2;
        this.playJazzBass(bar.bass[beatIdx], playTime, eighthDur * 1.7);
      }

      // 2) Warm Rhodes Electric Piano Chord on beat 1 and light syncopated comp on step 3
      if (stepInBar === 0) {
        this.playRhodesChord(bar.chord, playTime, eighthDur * 4.8, 0.085);
      } else if (stepInBar === 5) {
        this.playRhodesChord(bar.chord, playTime, eighthDur * 2.4, 0.045);
      }

      // 3) Velvety sparse melody note
      const melNote = bar.melody?.[stepInBar];
      if (typeof melNote === 'number') {
        this.playRhodesMelody(melNote, playTime, eighthDur * 1.9);
      }

      // 4) Soft brushed jazz ride / hi-hat texture
      if (stepInBar % 2 === 0 || stepInBar === 3 || stepInBar === 7) {
        this.playBrushRide(playTime, stepInBar % 2 === 0 ? 0.022 : 0.013);
      }

      this.nextEighthTime += eighthDur;
      this.currentStep = (this.currentStep + 1) % (JAZZ_PROGRESSION.length * 8);
    }
  }

  private playJazzBass(midi: number, time: number, dur: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playRhodesChord(midis: number[], time: number, dur: number, peakGain: number) {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, time);
    filter.connect(this.musicGain);

    midis.forEach((m, idx) => {
      if (!this.ctx) return;
      const t = time + idx * 0.022; // gentle rolled voicing
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(filter);

      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  private playRhodesMelody(midi: number, time: number, dur: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.065, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playBrushRide(time: number, peak: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(6800, time);
    filter.Q.setValueAtTime(2.5, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    src.start(time);
    src.stop(time + 0.08);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0,
    endFreq?: number
  ) {
    const sfx = this.getSfxDest();
    if (!sfx) return;
    const { ctx, dest } = sfx;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Soft wooden UI click for tabs, filters & station switches */
  playUiClick() {
    this.playTone(620, 0.055, 'triangle', 0.045, 0, 440);
  }

  /** Subtle oak-floor tap while walking or sprinting */
  playFootstep(isRunning = false) {
    const now = Date.now();
    const minIntervalMs = isRunning ? 215 : 340;
    if (now - this.lastFootstepMs < minIntervalMs) return;
    this.lastFootstepMs = now;
    const basePitch = isRunning ? 185 : 155;
    const pitch = basePitch + Math.random() * 25;
    const gain = isRunning ? 0.032 : 0.025;
    this.playTone(pitch, 0.045, 'triangle', gain, 0, pitch * 0.72);
  }

  /** Buoyant rising pitch glide when jumping */
  playJump() {
    this.playTone(280, 0.13, 'sine', 0.055, 0, 560);
    this.playTone(420, 0.09, 'triangle', 0.025, 0.02, 680);
  }

  /** Subtle warm floor cushion thud upon landing */
  playLand() {
    this.playTone(145, 0.06, 'triangle', 0.032, 0, 82);
  }

  /** Delicate glass apothecary bottle clink when picking an essential oil */
  playBottlePick() {
    this.playTone(1046.5, 0.14, 'sine', 0.065, 0);
    this.playTone(1567.98, 0.17, 'triangle', 0.038, 0.035);
  }

  /** Liquid droplet pitch-glide plop when adjusting oil drops */
  playDropLiquid(dropCount = 1) {
    const baseFreq = 460 + dropCount * 42;
    this.playTone(baseFreq, 0.09, 'sine', 0.065, 0, baseFreq * 1.45);
    this.playTone(baseFreq * 1.5, 0.08, 'sine', 0.03, 0.045);
  }

  /** Crisp soft wood/rattan tap when changing reeds, collar, or vessel */
  playInsertReeds() {
    this.playTone(392, 0.075, 'triangle', 0.055, 0, 320);
    this.playTone(587.33, 0.12, 'sine', 0.04, 0.04);
  }

  /** Cute bubbly pop for chat messages & quick reactions */
  playChatPop() {
    const now = Date.now();
    if (now - this.lastChatPopMs < 240) return;
    this.lastChatPopMs = now;
    this.playTone(580, 0.07, 'sine', 0.04, 0, 860);
  }

  /** Sweet ascending two-note pop when liking a diffuser */
  playHeartLike() {
    this.playTone(659.25, 0.1, 'sine', 0.055, 0);
    this.playTone(880, 0.16, 'sine', 0.06, 0.065);
  }

  /** Cute rising-then-falling meow chirp when petting the courtyard orange cat */
  playCatMeow() {
    this.playTone(640, 0.11, 'triangle', 0.065, 0, 920);
    this.playTone(900, 0.18, 'sine', 0.06, 0.095, 540);
  }

  /** Airy shimmer chord when sniffing a diffuser's Top -> Heart -> Base layers */
  playSniffChime() {
    this.playTone(523.25, 0.28, 'sine', 0.055, 0);
    this.playTone(659.25, 0.3, 'sine', 0.05, 0.11);
    this.playTone(783.99, 0.36, 'sine', 0.05, 0.22);
    this.playTone(1046.5, 0.48, 'triangle', 0.04, 0.34);
  }

  /** Warm jazzy Cmaj9 flourish when completing a Reed Diffuser */
  playSuccessFanfare() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.52, idx % 2 === 0 ? 'sine' : 'triangle', 0.055, idx * 0.075);
    });
  }
}

export const soundEngine = new SoundEngine();
