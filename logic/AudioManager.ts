
import { EnvEvent } from '../types';

class AudioManager {
  private ctx: AudioContext | null = null;
  private sequencerTimer: number | null = null;
  private step: number = 0;
  private currentEvent: EnvEvent = EnvEvent.NONE;
  private isPlaying: boolean = false;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // --- Sound Effects ---
  private createOsc(type: OscillatorType, freq: number, duration: number, volume: number, detune: number = 0) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    osc.detune.setValueAtTime(detune, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private createNoise(duration: number, volume: number, lowPass?: number) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    if (lowPass) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowPass, this.ctx.currentTime);
      noise.connect(filter);
      filter.connect(gain);
    } else {
      noise.connect(gain);
    }

    gain.connect(this.ctx.destination);
    noise.start();
  }

  playJump() { this.playFreqSlide(150, 600, 0.1, 0.1); }
  playAttack() { this.createNoise(0.1, 0.1); }
  playHit() { this.createNoise(0.2, 0.3, 400); this.createOsc('sine', 100, 0.2, 0.4); }
  playFall() { this.playFreqSlide(200, 50, 0.3, 0.1, 'sawtooth'); }
  playItem() { 
    this.createOsc('square', 600, 0.1, 0.05);
    setTimeout(() => this.createOsc('square', 800, 0.1, 0.05), 50);
  }
  playClash() { this.createNoise(0.05, 0.3); this.createOsc('triangle', 2000, 0.05, 0.1); }
  playHiccup() { this.createOsc('square', 440, 0.05, 0.03); }
  
  private playFreqSlide(f1: number, f2: number, dur: number, vol: number, type: OscillatorType = 'sine') {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(f2, this.ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  // --- Dynamic BGM System ---
  startBgm() {
    this.isPlaying = true;
    this.step = 0;
    this.runSequencer();
  }

  stopBgm() {
    this.isPlaying = false;
    if (this.sequencerTimer) clearInterval(this.sequencerTimer);
  }

  setEnv(event: EnvEvent) {
    this.currentEvent = event;
  }

  private runSequencer() {
    const tempo = 150; // ms per step
    this.sequencerTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      this.playBgmStep();
      this.step = (this.step + 1) % 16;
    }, tempo);
  }

  private playBgmStep() {
    if (!this.ctx) return;
    const time = this.ctx.currentTime;
    
    // Scale definition (C Pentatonic / Minor based on event)
    const tavernScale = [261.63, 293.66, 329.63, 392.00, 440.00]; // C4, D4, E4, G4, A4
    const midnightScale = [130.81, 155.56, 174.61, 185.00, 207.65]; // C3, Eb3, F3, Gb3, Ab3
    const discoScale = [261.63, 311.13, 349.23, 392.00, 466.16]; // C, Eb, F, G, Bb

    let freq = 0;
    let type: OscillatorType = 'square';
    let vol = 0.02;
    let dur = 0.15;

    // Pattern Logic
    switch(this.currentEvent) {
      case EnvEvent.MIDNIGHT:
        freq = midnightScale[Math.floor(Math.random() * midnightScale.length)];
        type = 'sine';
        vol = 0.04;
        dur = 0.4;
        break;
      case EnvEvent.DISCO:
        const discoBase = [261, 392, 523, 392];
        freq = this.step % 4 === 0 ? discoBase[0] : discoScale[Math.floor(Math.random() * discoScale.length)];
        if (this.step % 4 === 0) { // Kick drum
           this.createNoise(0.1, 0.08, 100);
           freq /= 2;
        }
        if (this.step % 8 === 4) this.createNoise(0.05, 0.05); // Snare
        type = 'sawtooth';
        vol = 0.03;
        break;
      case EnvEvent.EARTHQUAKE:
        freq = tavernScale[this.step % 3] / 2;
        this.createNoise(0.2, 0.05, 50); // Low rumble
        type = 'triangle';
        break;
      case EnvEvent.CHAOS_RAIN:
        freq = tavernScale[Math.floor(Math.random() * tavernScale.length)] * 1.5;
        if (Math.random() > 0.7) this.createNoise(0.02, 0.02, 8000); // Rain clicks
        type = 'square';
        dur = 0.05;
        break;
      default: // Normal Tavern
        const melody = [0, 2, 4, 3, 0, 2, 4, 7];
        freq = tavernScale[melody[this.step % 8]];
        if (this.step % 8 === 0) { // Beat
            this.createNoise(0.1, 0.03, 200);
        }
        // Ambient tavern chatter
        if (Math.random() > 0.9) this.createNoise(0.3, 0.01, 1000);
        type = 'square';
    }

    if (freq > 0) {
      this.createOsc(type, freq, dur, vol, (this.currentEvent === EnvEvent.EARTHQUAKE ? Math.random() * 50 : 0));
    }
  }

  playStart() {
    this.init();
    this.createOsc('triangle', 300, 0.1, 0.1);
    setTimeout(() => this.createOsc('triangle', 400, 0.1, 0.1), 100);
    setTimeout(() => this.createOsc('triangle', 500, 0.3, 0.1), 200);
  }

  playGameOver() {
    this.stopBgm();
    this.createOsc('sawtooth', 300, 0.2, 0.1);
    setTimeout(() => this.createOsc('sawtooth', 200, 0.5, 0.1), 200);
  }
}

export const audio = new AudioManager();
