class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Soft glass bottle clink when picking an essential oil from the shelf */
  playBottlePick() {
    this.playTone(987.77, 0.14, 'sine', 0.06, 0);
    this.playTone(1318.51, 0.18, 'triangle', 0.04, 0.04);
  }

  /** Gentle liquid drop plop when adjusting oil drops */
  playDropLiquid(dropCount = 1) {
    const baseFreq = 520 + dropCount * 45;
    this.playTone(baseFreq, 0.09, 'sine', 0.06, 0);
    this.playTone(baseFreq * 1.25, 0.1, 'sine', 0.04, 0.04);
  }

  /** Crisp soft wood/rattan tap when changing reeds or bottle style */
  playInsertReeds() {
    this.playTone(392, 0.08, 'triangle', 0.05, 0);
    this.playTone(587.33, 0.14, 'sine', 0.04, 0.05);
  }

  /** Airy ascending chime for sniffing a diffuser's Top -> Heart -> Base layers */
  playSniffChime() {
    this.playTone(523.25, 0.28, 'sine', 0.05, 0);
    this.playTone(659.25, 0.3, 'sine', 0.05, 0.12);
    this.playTone(783.99, 0.36, 'sine', 0.05, 0.24);
    this.playTone(1046.5, 0.45, 'triangle', 0.04, 0.36);
  }

  /** Warm studio chord when completing a Reed Diffuser */
  playSuccessFanfare() {
    const chord = [523.25, 659.25, 783.99, 987.77];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.45, 'sine', 0.055, idx * 0.08);
    });
  }
}

export const soundEngine = new SoundEngine();
