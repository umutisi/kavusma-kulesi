import { SimEvent } from './types';

/**
 * Pure Web Audio API music-box & gentle cozy SFX synthesizer.
 * Zero external asset dependencies; auto-unlocks on user gesture.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private master: GainNode | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem('kk_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('kk_muted', this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0,
    slideToFreq?: number
  ): void {
    if (this.muted || !this.ctx || !this.master) return;
    if (this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playEvents(events: SimEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'jump':
          this.playTone(ev.role === 'girl' ? 520 : 420, 0.14, 'sine', 0.2, 0, ev.role === 'girl' ? 760 : 610);
          break;
        case 'switch':
          if (ev.active) {
            this.playTone(587.33, 0.12, 'triangle', 0.22, 0);
            this.playTone(880, 0.22, 'sine', 0.18, 0.06);
          } else {
            this.playTone(440, 0.12, 'triangle', 0.15, 0, 330);
          }
          break;
        case 'crate_land':
          this.playTone(150, 0.12, 'triangle', 0.22, 0, 80);
          break;
        case 'portal':
          this.playTone(659.25, 0.16, 'sine', 0.18, 0, 987.77);
          this.playTone(987.77, 0.24, 'triangle', 0.14, 0.05, 1318.5);
          break;
        case 'beat_flip':
          this.playTone(783.99, 0.08, 'sine', 0.12, 0);
          break;
        case 'gravity_flip':
          this.playTone(392, 0.2, 'sine', 0.18, 0, 784);
          break;
        case 'respawn':
          this.playTone(523.25, 0.14, 'sine', 0.16, 0, 392);
          this.playTone(659.25, 0.18, 'sine', 0.14, 0.1);
          break;
        case 'dual_unlock':
          this.playChime([523.25, 659.25, 783.99, 1046.5], 0.08);
          break;
        case 'reunion':
          this.playReunionMelody();
          break;
      }
    }
  }

  playEmote(): void {
    this.playTone(880, 0.14, 'sine', 0.18, 0, 1046.5);
    this.playTone(1174.66, 0.2, 'sine', 0.15, 0.07);
  }

  private playChime(notes: number[], step: number): void {
    notes.forEach((n, i) => {
      this.playTone(n, 0.45, 'sine', 0.2, i * step);
      this.playTone(n * 2, 0.3, 'triangle', 0.07, i * step);
    });
  }

  playReunionMelody(): void {
    // Warm music-box ascending romantic arpeggio (Fmaj9 -> Cmaj7)
    const melody = [
      { f: 523.25, d: 0.0 },
      { f: 659.25, d: 0.12 },
      { f: 783.99, d: 0.24 },
      { f: 987.77, d: 0.36 },
      { f: 1046.5, d: 0.52 },
      { f: 1318.51, d: 0.68 },
      { f: 1567.98, d: 0.88 },
      { f: 1046.5, d: 1.15 }
    ];
    for (const note of melody) {
      this.playTone(note.f, 0.8, 'sine', 0.22, note.d);
      this.playTone(note.f * 0.5, 0.9, 'triangle', 0.1, note.d);
    }
  }
}
