// Synthesized WebAudio: every sound effect and the music bed is built from
// oscillators and noise buffers at runtime. No audio files, no network.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this._musicTimer = null;
    this._step = 0;
  }

  // Created lazily on the first user gesture so autoplay rules never block us.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() { this._tone(880, 0.08, 'square', 0.10, 220); }
  shootHot() { this._tone(660, 0.1, 'sawtooth', 0.12, 110); }
  enemyDie() { this._noise(0.22, 0.22, 1400); this._tone(320, 0.18, 'triangle', 0.14, 60); }
  playerHit() { this._noise(0.4, 0.35, 900); this._tone(160, 0.4, 'sawtooth', 0.22, 40); }
  powerup() { this._tone(523, 0.1, 'sine', 0.16); setTimeout(() => this._tone(784, 0.14, 'sine', 0.16), 70); }
  overheat() { this._tone(220, 0.35, 'sawtooth', 0.18, 90); }
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(f, 0.16, 'triangle', 0.16), i * 90));
  }
  bossWarn() { this._tone(98, 0.6, 'sawtooth', 0.22, 65); this._tone(147, 0.6, 'sawtooth', 0.14, 98); }
  upgrade() { this._tone(1047, 0.12, 'sine', 0.16); setTimeout(() => this._tone(1319, 0.18, 'sine', 0.16), 90); }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this._tone(f, 0.3, 'triangle', 0.18), i * 160));
  }

  // A slow neon bass pulse: root notes cycling Am – F – C – G, one step
  // every 0.42 s, plus a soft fifth on the off-beat. Keeps the menu alive
  // without ever needing a music file. Volume stays low under the SFX.
  startMusic() {
    if (!this.ctx || this._musicTimer) return;
    const roots = [110, 87.31, 130.81, 98];
    this._musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const root = roots[this._step % roots.length];
      const fifth = root * 1.5;
      this._musicNote(root, 0.4, 'triangle', 0.5);
      if (this._step % 2 === 1) this._musicNote(fifth, 0.28, 'sine', 0.22);
      this._step += 1;
    }, 420);
  }

  _musicNote(freq, dur, type, vol) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
}
