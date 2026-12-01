// Synthesised sound: every blip is drawn from oscillators, no audio files.
// A tiny arpeggio loop hums under play; pickups, grazes, dashes, hits and the
// boss each get their own voice so the ear always knows what just happened.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  pickup(chainStep) {
    // Pitch climbs with the chain step: a full chain sounds like a ladder.
    this.blip(520 + chainStep * 60, 0.12, 'sine', 0.14, 780 + chainStep * 60);
  }

  surge() {
    [660, 880, 1100].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.18, 'triangle', 0.13), i * 70);
    });
  }

  graze() {
    this.blip(1400, 0.07, 'sine', 0.07, 1900);
  }

  dash() {
    this.blip(300, 0.16, 'sawtooth', 0.06, 900);
  }

  hit() {
    this.blip(160, 0.3, 'square', 0.16, 50);
  }

  bossDown() {
    [220, 330, 440, 660].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.25, 'triangle', 0.14), i * 90);
    });
  }

  waveClear() {
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.16, 'triangle', 0.11), i * 80);
    });
  }

  gameOver() {
    [392, 311, 233, 175].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.3, 'triangle', 0.12), i * 140);
    });
  }

  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    // A slow minor arpeggio: A C E G, one note every 240 ms.
    const notes = [220, 261.63, 329.63, 392, 329.63, 261.63];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      this.blip(notes[this.musicStep % notes.length], 0.22, 'triangle', 0.035);
      this.musicStep++;
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
