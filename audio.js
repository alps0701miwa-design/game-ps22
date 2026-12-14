// Procedural Web Audio API soundscape for Pripyat 1986 PS2 Demo
export class PripyatAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.geigerTimer = 0;
    this.windGain = null;
  }

  init() {
    if (this.started) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.started = true;
    this._startWindAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.55, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  _startWindAmbience() {
    const ctx = this.ctx;
    // Desolate filtered pink-ish wind noise blowing through glassless Pripyat window
    const bufSize = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.8;

    // Slow eerie gust LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Sub-drone for Silent Hill 2 dread atmosphere
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 46;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.06;
    drone.connect(droneGain);
    droneGain.connect(this.master);
    drone.start();

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.24;
    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
  }

  update(dt, nearWindowFactor) {
    if (!this.started || !this.ctx || this.muted) return;
    if (this.windGain) {
      const target = 0.18 + nearWindowFactor * 0.24;
      this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    // Occasional Geiger counter clicks (more frequent near the open window!)
    const rate = 0.55 + nearWindowFactor * 3.8;
    this.geigerTimer -= dt;
    if (this.geigerTimer <= 0) {
      this._playGeigerClick(0.06 + nearWindowFactor * 0.08);
      this.geigerTimer = -Math.log(Math.max(0.01, Math.random())) / rate;
    }
  }

  _playGeigerClick(vol = 0.08) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400 + Math.random() * 900, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.01);
  }

  playFootstep(surface = 'tile') {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = surface === 'water' ? 0.14 : (surface === 'glass' ? 0.12 : 0.08);
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, surface === 'water' ? 1.8 : 2.8);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    if (surface === 'water') {
      flt.type = 'bandpass';
      flt.frequency.value = 1100 + Math.random() * 450;
      flt.Q.value = 0.9;
      gain.gain.value = 0.30;
    } else if (surface === 'glass') {
      flt.type = 'highpass';
      flt.frequency.value = 2600 + Math.random() * 900;
      gain.gain.value = 0.28;
    } else {
      flt.type = 'lowpass';
      flt.frequency.value = 620 + Math.random() * 180;
      gain.gain.value = 0.25;
    }
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  playClick(high = false) {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 640 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 420 : 160, now + 0.07);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playChime() {
    // Classic eerie Silent Hill 2 item/examine chime
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.12, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.55);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.6);
    });
  }
}
