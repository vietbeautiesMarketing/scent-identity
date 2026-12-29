interface MusicBar {
  bass: number[]; // 4 quarter-beat MIDI notes
  chord: number[]; // Warm felt-piano voicing MIDI notes
  melody?: (number | null)[]; // 8 eighth-note slots
}

interface CourtyardAmbienceNodes {
  truckEngineOsc: OscillatorNode;
  truckEngineFilter: BiquadFilterNode;
  truckEngineGain: GainNode;
  truckRoadSrc: AudioBufferSourceNode;
  truckRoadFilter: BiquadFilterNode;
  truckRoadGain: GainNode;
}

// 16-bar Cozy Christmas Music-Box Medley in G Major at 104 BPM:
// Bars 1–8: Jingle Bells chorus -> Bars 9–16: We Wish You a Merry Christmas
const CHRISTMAS_MEDLEY: MusicBar[] = [
  // --- Part A: Jingle Bells Chorus ---
  {
    bass: [43, 50, 47, 50], // G2 - D3 - B2 - D3
    chord: [59, 62, 66, 67], // B3 D4 F#4 G4
    melody: [71, null, 71, null, 71, null, null, null], // B4 - B4 - B4
  },
  {
    bass: [43, 50, 47, 50],
    chord: [59, 62, 66, 67],
    melody: [71, null, 71, null, 71, null, null, null], // B4 - B4 - B4
  },
  {
    bass: [43, 50, 47, 50],
    chord: [59, 62, 66, 69],
    melody: [71, null, 74, null, 67, null, null, 69], // B4 - D5 - G4 - A4
  },
  {
    bass: [48, 52, 55, 52], // C3 - E3 - G3 - E3
    chord: [60, 64, 67, 71], // C4 E4 G4 B4
    melody: [71, null, null, null, null, null, null, null], // B4...
  },
  {
    bass: [48, 52, 55, 52],
    chord: [60, 64, 67, 71],
    melody: [72, null, 72, null, 72, null, null, 72], // C5 - C5 - C5 - C5
  },
  {
    bass: [43, 50, 47, 50],
    chord: [59, 62, 66, 67],
    melody: [72, null, 71, null, 71, null, 71, 71], // C5 - B4 - B4 - B4 B4
  },
  {
    bass: [45, 52, 38, 45], // A2 - E3 - D2 - A2
    chord: [57, 61, 64, 67], // A3 C#4 E4 G4
    melody: [71, null, 69, null, 69, null, 71, null], // B4 - A4 - A4 - B4
  },
  {
    bass: [38, 45, 50, 45], // D2 - A2 - D3 - A2
    chord: [57, 60, 64, 66], // A3 C4 E4 F#4
    melody: [69, null, null, null, 74, null, null, 62], // A4 - D5 - (pickup D4)
  },

  // --- Part B: We Wish You a Merry Christmas ---
  {
    bass: [43, 50, 47, 50], // G2 - D3 - B2 - D3
    chord: [59, 62, 67, 71], // B3 D4 G4 B4
    melody: [67, null, 67, 69, 67, 66, 64, null], // G4 - G4 A4 G4 F#4 - E4
  },
  {
    bass: [40, 47, 48, 52], // E2 - B2 - C3 - E3
    chord: [59, 64, 67, 71], // B3 E4 G4 B4
    melody: [64, null, 64, null, 69, null, 69, 71], // E4 - E4 - A4 - A4 B4
  },
  {
    bass: [45, 52, 38, 45], // A2 - E3 - D2 - A2
    chord: [57, 60, 64, 67], // A3 C4 E4 G4
    melody: [69, 67, 66, null, 62, null, 62, null], // A4 G4 F#4 - D4 - D4
  },
  {
    bass: [38, 45, 43, 47], // D2 - A2 - G2 - B2
    chord: [57, 60, 62, 66], // A3 C4 D4 F#4
    melody: [71, null, 71, 72, 71, 69, 67, null], // B4 - B4 C5 B4 A4 - G4
  },
  {
    bass: [40, 47, 43, 50], // E2 - B2 - G2 - D3
    chord: [59, 62, 64, 67], // B3 D4 E4 G4
    melody: [64, null, 62, 62, 64, null, 69, null], // E4 - D4 D4 E4 - A4
  },
  {
    bass: [48, 52, 38, 45], // C3 - E3 - D2 - A2
    chord: [57, 60, 64, 66], // A3 C4 E4 F#4
    melody: [66, null, 67, null, null, null, 62, null], // F#4 - G4 - (breath D4)
  },
  {
    bass: [48, 55, 38, 45], // C3 - G3 - D2 - A2
    chord: [60, 64, 67, 71], // C4 E4 G4 B4
    melody: [67, null, 69, null, 71, null, 66, null], // G4 - A4 - B4 - F#4
  },
  {
    bass: [43, 50, 38, 45], // G2 - D3 - D2 - A2
    chord: [59, 62, 66, 69], // B3 D4 F#4 A4
    melody: [67, null, null, null, null, null, null, null], // G4...
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientNoiseBuffer: AudioBuffer | null = null;
  private courtyardAmbience: CourtyardAmbienceNodes | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.72;
  private isMusicRunning = false;
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextEighthTime = 0;
  private currentStep = 0; // 0..127 (16 bars * 8 eighth-notes)
  private lastFootstepMs = 0;
  private lastChatPopMs = 0;
  private lastHoverSparkleMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);
      this.compressor.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.85 : 0;
      this.musicGain.connect(this.compressor);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 1.55 : 0;
      this.sfxGain.connect(this.compressor);

      // Short noise buffer for brushed ride, sleigh bells & footstep crunch
      const length = Math.floor(this.ctx.sampleRate * 0.16);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // 2-second smooth pink-ish noise buffer for looping wind, water & truck road whoosh
      const ambLen = Math.floor(this.ctx.sampleRate * 2.0);
      const ambBuf = this.ctx.createBuffer(1, ambLen, this.ctx.sampleRate);
      const ambData = ambBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < ambLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        ambData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.06) * 2.2));
      }
      this.ambientNoiseBuffer = ambBuf;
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

  /** Cleanly tears down timers, ambient loops, gain nodes and AudioContext */
  dispose() {
    this.stopJazzMusic();
    this.teardownCourtyardAmbience();
    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      this.compressor = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
      this.ambientNoiseBuffer = null;
      ctxToClose.close().catch(() => {});
    }
  }

  unlockAndStart() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicEnabled && !this.isMusicRunning) {
      this.startJazzMusic();
    }
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopJazzMusic();
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      const now = ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.85, now, 0.15);
    }
    if (!this.isMusicRunning) {
      this.startJazzMusic();
    }
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(enabled ? 1.55 : 0, now, 0.04);
    }
    if (!enabled) {
      this.stopCourtyardAmbience();
    }
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.musicGain && this.musicEnabled) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.85, now, 0.08);
    }
  }

  /** Backward-compatible helper */
  setMuted(muted: boolean) {
    this.setMusicEnabled(!muted);
    this.setSfxEnabled(!muted);
  }

  startJazzMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicEnabled || this.isMusicRunning) return;

    this.isMusicRunning = true;
    this.nextEighthTime = ctx.currentTime + 0.08;
    if (this.musicGain) {
      const now = ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.85, now, 0.28);
    }

    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => this.scheduleMusicAhead(), 85);
  }

  stopJazzMusic() {
    this.isMusicRunning = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0, now, 0.035);
    }
  }

  private ensureCourtyardAmbience(): CourtyardAmbienceNodes | null {
    if (!this.sfxEnabled) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.ambientNoiseBuffer) return null;
    if (this.courtyardAmbience) return this.courtyardAmbience;

    const now = ctx.currentTime;

    // 2) Delivery truck engine purr + tire road whoosh
    const truckEngineOsc = ctx.createOscillator();
    truckEngineOsc.type = 'sawtooth';
    truckEngineOsc.frequency.setValueAtTime(58, now);
    const truckEngineFilter = ctx.createBiquadFilter();
    truckEngineFilter.type = 'lowpass';
    truckEngineFilter.frequency.setValueAtTime(190, now);
    const truckEngineGain = ctx.createGain();
    truckEngineGain.gain.setValueAtTime(0, now);
    truckEngineOsc.connect(truckEngineFilter);
    truckEngineFilter.connect(truckEngineGain);
    truckEngineGain.connect(this.sfxGain);
    truckEngineOsc.start(now);

    const truckRoadSrc = ctx.createBufferSource();
    truckRoadSrc.buffer = this.ambientNoiseBuffer;
    truckRoadSrc.loop = true;
    const truckRoadFilter = ctx.createBiquadFilter();
    truckRoadFilter.type = 'bandpass';
    truckRoadFilter.frequency.setValueAtTime(420, now);
    truckRoadFilter.Q.setValueAtTime(1.2, now);
    const truckRoadGain = ctx.createGain();
    truckRoadGain.gain.setValueAtTime(0, now);
    truckRoadSrc.connect(truckRoadFilter);
    truckRoadFilter.connect(truckRoadGain);
    truckRoadGain.connect(this.sfxGain);
    truckRoadSrc.start(now);

    this.courtyardAmbience = {
      truckEngineOsc,
      truckEngineFilter,
      truckEngineGain,
      truckRoadSrc,
      truckRoadFilter,
      truckRoadGain,
    };
    return this.courtyardAmbience;
  }

  private teardownCourtyardAmbience() {
    const nodes = this.courtyardAmbience;
    if (!nodes) return;
    this.courtyardAmbience = null;
    try {
      nodes.truckEngineOsc.stop();
      nodes.truckRoadSrc.stop();
      nodes.truckEngineGain.disconnect();
      nodes.truckRoadGain.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
  }

  /** Modulates live Koi pond water trickle and moving delivery truck audio in the courtyard */
  updateCourtyardAmbience({
    truckSpeed,
    truckProximity,
  }: {
    truckSpeed: number;
    truckProximity: number;
    time?: number;
  }) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const nodes = this.ensureCourtyardAmbience();
    if (!nodes) return;

    const now = this.ctx.currentTime;
    const clampedTruckProx = Math.max(0, Math.min(1, truckProximity));
    const clampedSpeed = truckSpeed <= 0.08 ? 0 : Math.max(0, Math.min(1, truckSpeed));

    // Truck engine purr & road tire whoosh strictly only while pickup truck is moving
    const truckMotion = clampedSpeed > 0 ? clampedSpeed * (0.35 + clampedTruckProx * 0.65) : 0;
    nodes.truckEngineOsc.frequency.setTargetAtTime(56 + clampedSpeed * 18, now, 0.14);
    nodes.truckEngineGain.gain.setTargetAtTime(truckMotion * 0.095, now, 0.12);
    nodes.truckRoadGain.gain.setTargetAtTime(truckMotion * 0.085, now, 0.12);
  }

  /** Silences all continuous courtyard ambient loops (used when entering Studio or muting SFX) */
  stopCourtyardAmbience() {
    const nodes = this.courtyardAmbience;
    if (!nodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    nodes.truckEngineGain.gain.setTargetAtTime(0, now, 0.08);
    nodes.truckRoadGain.gain.setTargetAtTime(0, now, 0.08);
  }

  private scheduleMusicAhead() {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || !this.isMusicRunning) return;
    if (this.ctx.state === 'suspended') return;

    const eighthDur = 60 / 104 / 2; // 104 BPM cozy Christmas music-box
    const lookahead = 0.25;

    while (this.nextEighthTime < this.ctx.currentTime + lookahead) {
      const barIdx = Math.floor(this.currentStep / 8) % CHRISTMAS_MEDLEY.length;
      const stepInBar = this.currentStep % 8;
      const bar = CHRISTMAS_MEDLEY[barIdx];

      const playTime = this.nextEighthTime;

      if (stepInBar % 2 === 0) {
        const beatIdx = stepInBar / 2;
        this.playWarmBass(bar.bass[beatIdx], playTime, eighthDur * 1.75);
      }

      if (stepInBar === 0) {
        this.playWarmFeltChord(bar.chord, playTime, eighthDur * 4.8, 0.115);
      } else if (stepInBar === 4) {
        this.playWarmFeltChord(bar.chord, playTime, eighthDur * 2.8, 0.065);
      }

      const melNote = bar.melody?.[stepInBar];
      if (typeof melNote === 'number') {
        this.playMusicBoxLead(melNote, playTime, eighthDur * 2.2);
      }

      if (stepInBar === 2 || stepInBar === 6) {
        this.playSleighBell(playTime, this.musicGain, 0.042);
      } else if (stepInBar === 7 && barIdx % 2 === 1) {
        this.playSleighBell(playTime, this.musicGain, 0.024);
      }
      if (stepInBar % 2 === 0) {
        this.playBrushRide(playTime, 0.02);
      }

      this.nextEighthTime += eighthDur;
      this.currentStep = (this.currentStep + 1) % (CHRISTMAS_MEDLEY.length * 8);
    }
  }

  private playWarmBass(midi: number, time: number, dur: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(460, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.21, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playWarmFeltChord(midis: number[], time: number, dur: number, peakGain: number) {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, time);
    filter.connect(this.musicGain);

    midis.forEach((m, idx) => {
      if (!this.ctx) return;
      const t = time + idx * 0.024;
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

  private playMusicBoxLead(midi: number, time: number, dur: number) {
    if (!this.ctx || !this.musicGain) return;
    const baseFreq = midiToFreq(midi);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, time);
    filter.connect(this.musicGain);

    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, time);
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(0.135, time + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc1.connect(g1);
    g1.connect(filter);
    osc1.start(time);
    osc1.stop(time + dur + 0.04);

    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2, time);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(0.038, time + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.65);
    osc2.connect(g2);
    g2.connect(filter);
    osc2.start(time);
    osc2.stop(time + dur * 0.65 + 0.03);
  }

  private playBrushRide(time: number, peak: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(6400, time);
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

  private playSleighBell(time: number, dest: AudioNode, peak = 0.042) {
    if (!this.ctx || !this.noiseBuffer) return;

    [7800, 10400].forEach((freq, idx) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, time);
      bp.Q.setValueAtTime(idx === 0 ? 5.5 : 7.0, time);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak * (idx === 0 ? 1 : 0.7), time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);

      src.start(time);
      src.stop(time + 0.12);
    });

    const bellOsc = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(3520, time);
    bellGain.gain.setValueAtTime(0.0001, time);
    bellGain.gain.linearRampToValueAtTime(peak * 0.2, time + 0.006);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    bellOsc.connect(bellGain);
    bellGain.connect(dest);
    bellOsc.start(time);
    bellOsc.stop(time + 0.1);
  }

  private playNoiseBurst(
    filterFreq: number,
    q: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0
  ) {
    const sfx = this.getSfxDest();
    if (!sfx || !this.noiseBuffer) return;
    const { ctx, dest } = sfx;

    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(now);
    src.stop(now + durationSec + 0.02);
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
    this.playTone(620, 0.055, 'triangle', 0.048, 0, 440);
  }

  /** Walk & brisk running footsteps with surface-aware crunch/tap */
  playFootstep(isRunning = false, surface: 'studio' | 'courtyard' = 'studio') {
    const now = Date.now();
    const minIntervalMs = isRunning ? 195 : 335;
    if (now - this.lastFootstepMs < minIntervalMs) return;
    this.lastFootstepMs = now;

    const basePitch = isRunning ? 195 : 155;
    const pitch = basePitch + Math.random() * 26;
    const tapGain = isRunning ? 0.075 : 0.045;
    this.playTone(pitch, isRunning ? 0.05 : 0.045, 'triangle', tapGain, 0, pitch * 0.68);

    if (isRunning) {
      // Brisk running scuff/crunch
      const crunchFreq = surface === 'courtyard' ? 2200 + Math.random() * 450 : 950 + Math.random() * 200;
      this.playNoiseBurst(crunchFreq, 1.8, 0.045, surface === 'courtyard' ? 0.075 : 0.055);
    }
  }

  /** Buoyant rising pitch glide when jumping */
  playJump() {
    this.playTone(280, 0.13, 'sine', 0.058, 0, 560);
    this.playTone(420, 0.09, 'triangle', 0.028, 0.02, 680);
  }

  /** Subtle warm floor cushion thud upon landing */
  playLand() {
    this.playTone(145, 0.06, 'triangle', 0.036, 0, 82);
  }

  /** Boutique door latch click, wooden swing & warm brass shop bell */
  playDoorOpen() {
    // Brass latch click
    this.playTone(1200, 0.028, 'triangle', 0.085, 0, 480);
    // Warm wooden door swing
    this.playTone(210, 0.19, 'triangle', 0.08, 0.03, 175);
    this.playNoiseBurst(520, 1.2, 0.12, 0.045, 0.03);
    // Welcoming boutique shop-door brass bell
    this.playTone(1318.51, 0.24, 'sine', 0.075, 0.09); // E6
    this.playTone(1975.53, 0.3, 'triangle', 0.055, 0.15); // B6
  }

  /** Grand multi-layered 3D Studio double-door opening with radiant light chime */
  playGrandStudioDoorOpen() {
    // 1) Crisp brass handle latch & unlock click
    this.playTone(1350, 0.032, 'triangle', 0.11, 0, 520);
    this.playTone(880, 0.04, 'sine', 0.09, 0.025, 420);

    // 2) Deep warm wooden double-door swing & airy whoosh
    this.playTone(165, 0.42, 'triangle', 0.12, 0.08, 118);
    this.playTone(235, 0.38, 'sawtooth', 0.035, 0.1, 165);
    this.playNoiseBurst(460, 1.0, 0.48, 0.08, 0.09);

    // 3) Shimmering golden radiant chime arpeggio & light-bloom swell
    const shimmerNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
    shimmerNotes.forEach((freq, idx) => {
      const delay = 0.35 + idx * 0.085;
      this.playTone(freq, 0.45, 'sine', 0.095, delay);
      this.playTone(freq * 1.5, 0.32, 'triangle', 0.038, delay + 0.02);
    });
    this.playNoiseBurst(2600, 0.9, 0.9, 0.05, 0.42);
  }


  /** Delicate glass apothecary bottle clink when picking an essential oil */
  playBottlePick() {
    this.playTone(1046.5, 0.14, 'sine', 0.068, 0);
    this.playTone(1567.98, 0.17, 'triangle', 0.04, 0.035);
  }

  /** Subtle glassy hover chime when gliding across shelf bottles */
  playHoverSparkle() {
    const now = Date.now();
    if (now - this.lastHoverSparkleMs < 95) return;
    this.lastHoverSparkleMs = now;
    const pitch = 1318.5 + Math.random() * 240;
    this.playTone(pitch, 0.065, 'sine', 0.024, 0);
  }

  /** Liquid droplet pitch-glide plop when adjusting oil drops */
  playDropLiquid(dropCount = 1) {
    const baseFreq = 460 + dropCount * 42;
    this.playTone(baseFreq, 0.09, 'sine', 0.068, 0, baseFreq * 1.45);
    this.playTone(baseFreq * 1.5, 0.08, 'sine', 0.032, 0.045);
  }

  /** Crisp soft wood/rattan tap when changing reeds, collar, or vessel */
  playInsertReeds() {
    this.playTone(392, 0.075, 'triangle', 0.058, 0, 320);
    this.playTone(587.33, 0.12, 'sine', 0.042, 0.04);
  }

  /** Cozy wooden stool & cushion plop when sitting down */
  playSitDown() {
    this.playTone(210, 0.08, 'triangle', 0.052, 0, 145);
    this.playTone(320, 0.07, 'sine', 0.032, 0.03, 240);
  }

  /** Cute bubbly pop for chat messages & quick reactions */
  playChatPop() {
    const now = Date.now();
    if (now - this.lastChatPopMs < 240) return;
    this.lastChatPopMs = now;
    this.playTone(580, 0.07, 'sine', 0.042, 0, 860);
  }

  /** Sweet ascending two-note pop when liking a diffuser */
  playHeartLike() {
    this.playTone(659.25, 0.1, 'sine', 0.058, 0);
    this.playTone(880, 0.16, 'sine', 0.062, 0.065);
  }

  /** Expressive vowel-formant cat "Meow~" when petting or talking with courtyard cats */
  playCatMeow() {
    const sfx = this.getSfxDest();
    if (!sfx) return;
    const { ctx, dest } = sfx;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(810, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(470, now + 0.34);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(3.0, now);
    formant.frequency.setValueAtTime(740, now);
    formant.frequency.exponentialRampToValueAtTime(1320, now + 0.11);
    formant.frequency.exponentialRampToValueAtTime(620, now + 0.34);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.38);

    // Warm harmonic sine body so the meow cuts clearly through holiday music
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(520, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(810, now + 0.09);
    bodyOsc.frequency.exponentialRampToValueAtTime(470, now + 0.34);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.11, now + 0.045);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(dest);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.36);
  }

  /** Loud, playful double-yap Shiba Inu bark ("gâu-gâu!") when petting or talking with Mo Mo */
  playDogBark() {
    const sfx = this.getSfxDest();
    if (!sfx) return;
    const { ctx, dest } = sfx;

    [0, 0.14].forEach((offset, idx) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const startPitch = idx === 0 ? 310 : 350;
      osc.frequency.setValueAtTime(startPitch, now);
      osc.frequency.exponentialRampToValueAtTime(startPitch * 1.48, now + 0.025);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.1);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.4, now);
      bp.frequency.setValueAtTime(740, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.1);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.13);

      // Warm chest body layer for punchier bark
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(startPitch * 0.5, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(dest);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.11);
    });
    this.playNoiseBurst(850, 1.4, 0.055, 0.06, 0.01);
  }

  /** Festive sleigh-bell shake + holiday celesta triad (Santa, start) */
  playSleighJingle() {
    const sfx = this.getSfxDest();
    if (sfx) {
      this.playSleighBell(sfx.ctx.currentTime, sfx.dest, 0.07);
      this.playSleighBell(sfx.ctx.currentTime + 0.11, sfx.dest, 0.055);
    }
    this.playTone(698.46, 0.18, 'sine', 0.045, 0.02);
    this.playTone(880, 0.2, 'sine', 0.042, 0.07);
    this.playTone(1046.5, 0.26, 'triangle', 0.038, 0.12);
  }

  /** Short pentatonic pluck, like a đàn tranh run (Tết: start, lì xì) */
  playTetMelody() {
    const notes = [587.33, 659.26, 783.99, 880, 1046.5, 1174.66, 1046.5, 1174.66];
    notes.forEach((freq, i) => {
      this.playTone(freq, i === notes.length - 1 ? 0.6 : 0.26, 'triangle', 0.05, i * 0.085);
    });
  }

  /** Magical cascading glockenspiel chime when tapping the Christmas tree */
  playChristmasTreeChime() {
    const notes = [698.46, 880, 1046.5, 1174.66, 1396.91, 1760];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.34, i % 2 === 0 ? 'sine' : 'triangle', 0.045, i * 0.055);
    });
    const sfx = this.getSfxDest();
    if (sfx) {
      this.playSleighBell(sfx.ctx.currentTime + 0.06, sfx.dest, 0.052);
    }
  }

  /** Playful sparkle arpeggio & pop when opening a mystery gift box */
  playGiftOpen() {
    this.playTone(420, 0.08, 'sine', 0.065, 0, 780);
    const sparkle = [698.46, 880, 1046.5, 1318.5, 1396.91];
    sparkle.forEach((freq, idx) => {
      this.playTone(freq, 0.38, idx % 2 === 0 ? 'sine' : 'triangle', 0.055, 0.06 + idx * 0.055);
    });
    const sfx = this.getSfxDest();
    if (sfx) {
      this.playSleighBell(sfx.ctx.currentTime + 0.08, sfx.dest, 0.055);
    }
  }

  /** Uplifting 4-note festive chime when completing a mission */
  playMissionComplete() {
    const notes = [587.33, 698.46, 880, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.3, idx === 3 ? 'triangle' : 'sine', 0.052, idx * 0.065);
    });
  }

  /** Airy shimmer chord when sniffing a diffuser's Top -> Heart -> Base layers */
  playSniffChime() {
    this.playTone(523.25, 0.28, 'sine', 0.055, 0);
    this.playTone(659.25, 0.3, 'sine', 0.05, 0.11);
    this.playTone(783.99, 0.36, 'sine', 0.05, 0.22);
    this.playTone(1046.5, 0.48, 'triangle', 0.04, 0.34);
  }

  /** Warm festive flourish with sleigh-bell shimmer when completing a Reed Diffuser */
  playSuccessFanfare() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.52, idx % 2 === 0 ? 'sine' : 'triangle', 0.058, idx * 0.075);
    });
    const sfx = this.getSfxDest();
    if (sfx) {
      this.playSleighBell(sfx.ctx.currentTime + 0.12, sfx.dest, 0.055);
    }
  }
}

const globalAudioHolder =
  typeof window !== 'undefined'
    ? (window as unknown as { __MIYAKO_SOUND_ENGINE__?: SoundEngine })
    : null;

if (globalAudioHolder?.__MIYAKO_SOUND_ENGINE__) {
  globalAudioHolder.__MIYAKO_SOUND_ENGINE__.dispose();
}

export const soundEngine = new SoundEngine();

if (globalAudioHolder) {
  globalAudioHolder.__MIYAKO_SOUND_ENGINE__ = soundEngine;
}

const hot = (import.meta as ImportMeta & { hot?: { dispose: (cb: () => void) => void } }).hot;
if (hot) {
  hot.dispose(() => {
    soundEngine.dispose();
  });
}
