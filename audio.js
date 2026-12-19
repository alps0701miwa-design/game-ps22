// Procedural Web Audio API soundscape for 1986
export class PripyatAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.geigerTimer = 0;
    this.windGain = null;
    this.tramMotorOsc = null;
    this.tramMotorGain = null;
    this.tramClackTimer = 0;
    this.elevMotorOsc = null;
    this.elevMotorGain = null;
    this.sharedNoiseBuf = null;
    this.activeVoices = 0;
    this.maxVoices = 6;
    this.lastStepAt = 0;
    this.lastGeigerAt = 0;
  }

  _acquireVoice(durationSec = 0.2) {
    if (this.activeVoices >= this.maxVoices) return false;
    this.activeVoices++;
    setTimeout(() => { this.activeVoices = Math.max(0, this.activeVoices - 1); }, Math.max(60, Math.ceil(durationSec * 1000) + 20));
    return true;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0.0 : 0.55;
    // Lightweight dynamics compressor prevents clipping & smooths concurrent sounds
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.12;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    // Single reusable 0.6s white-noise buffer -> ZERO per-footstep AudioBuffer GC allocation!
    const nLen = Math.floor(this.ctx.sampleRate * 0.6);
    this.sharedNoiseBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const nCh = this.sharedNoiseBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nCh[i] = Math.random() * 2 - 1;
    this.started = true;
    this._startWindAmbience();
    this._initContinuousMachines();
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.55, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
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

  update(dt, windFactor, radFactor = windFactor) {
    if (!this.started || !this.ctx || this.muted) return;
    if (this.windGain) {
      const target = 0.14 + windFactor * 0.28;
      this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.28);
    }
    // Occasional Geiger counter clicks (stronger near open window & outside near the 16F emblem tower!)
    const rate = 0.45 + radFactor * 3.8;
    this.geigerTimer -= dt;
    if (this.geigerTimer <= 0) {
      this._playGeigerClick(0.055 + radFactor * 0.08);
      this.geigerTimer = -Math.log(Math.max(0.01, Math.random())) / rate;
    }
  }

  _playGeigerClick(vol = 0.08) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastGeigerAt < 0.09 || !this._acquireVoice(0.02)) return;
    this.lastGeigerAt = now;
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

  playFootstep(surface = 'tile', running = false) {
    if (!this.started || !this.ctx || this.muted || !this.sharedNoiseBuf) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastStepAt < (running ? 0.14 : 0.22)) return;
    const dur = surface === 'water' ? (running ? 0.15 : 0.13) : (surface === 'glass' ? 0.11 : (running ? 0.085 : 0.075));
    if (!this._acquireVoice(dur)) return;
    this.lastStepAt = now;
    const src = ctx.createBufferSource();
    src.buffer = this.sharedNoiseBuf;

    const flt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const boost = running ? 1.38 : 1.0;
    let peak = 0.25 * boost;
    if (surface === 'water') {
      flt.type = 'bandpass';
      flt.frequency.value = (running ? 1350 : 1100) + Math.random() * 450;
      flt.Q.value = 0.85;
      peak = 0.28 * boost;
    } else if (surface === 'glass') {
      flt.type = 'highpass';
      flt.frequency.value = 2600 + Math.random() * 900;
      peak = 0.26 * boost;
    } else if (surface === 'pavement') {
      flt.type = 'bandpass';
      flt.frequency.value = (running ? 1120 : 920) + Math.random() * 340;
      flt.Q.value = 0.7;
      peak = 0.24 * boost;
    } else if (surface === 'corridor') {
      flt.type = 'lowpass';
      flt.frequency.value = (running ? 640 : 480) + Math.random() * 140;
      peak = 0.26 * boost;
    } else {
      flt.type = 'lowpass';
      flt.frequency.value = (running ? 780 : 620) + Math.random() * 180;
      peak = 0.24 * boost;
    }
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.master);
    src.start(now, Math.random() * 0.3, dur);
  }

  playBreath(heavy = false) {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = heavy ? 0.55 : 0.38;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = heavy ? 780 : 920;
    flt.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.value = heavy ? 0.16 : 0.09;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playStairsTransition(goingDown = true) {
    // Classic Silent Hill 2 echoing concrete stairwell steps during floor transition!
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const steps = 5;
    for (let s = 0; s < steps; s++) {
      const t = now + 0.08 + s * 0.19;
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      const baseF = goingDown ? (420 - s * 22) : (320 + s * 26);
      flt.frequency.value = baseF + Math.random() * 60;
      flt.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(t);
    }
    // Heavy metallic stairwell door thud at arrival
    const thudT = now + 1.05;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, thudT);
    osc.frequency.exponentialRampToValueAtTime(42, thudT + 0.16);
    g.gain.setValueAtTime(0.26, thudT);
    g.gain.exponentialRampToValueAtTime(0.001, thudT + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(thudT);
    osc.stop(thudT + 0.20);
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

  _initContinuousMachines() {
    const ctx = this.ctx;
    // Continuous velocity-modulated tram traction motor hum
    const tOsc = ctx.createOscillator();
    tOsc.type = 'sawtooth';
    tOsc.frequency.value = 64;
    const tFlt = ctx.createBiquadFilter();
    tFlt.type = 'lowpass';
    tFlt.frequency.value = 260;
    const tGain = ctx.createGain();
    tGain.gain.value = 0.0;
    tOsc.connect(tFlt);
    tFlt.connect(tGain);
    tGain.connect(this.master);
    tOsc.start();
    this.tramMotorOsc = tOsc;
    this.tramMotorGain = tGain;

    // Continuous mechanical elevator motor hum
    const eOsc = ctx.createOscillator();
    eOsc.type = 'triangle';
    eOsc.frequency.value = 82;
    const eFlt = ctx.createBiquadFilter();
    eFlt.type = 'lowpass';
    eFlt.frequency.value = 210;
    const eGain = ctx.createGain();
    eGain.gain.value = 0.0;
    eOsc.connect(eFlt);
    eFlt.connect(eGain);
    eGain.connect(this.master);
    eOsc.start();
    this.elevMotorOsc = eOsc;
    this.elevMotorGain = eGain;
  }

  updateTramAudio(dt, speedNorm = 0, proximity = 0) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const active = !this.muted && proximity > 0.01 && speedNorm > 0.02;
    if (this.tramMotorGain && this.tramMotorOsc) {
      const targetG = active ? (0.04 + 0.14 * speedNorm) * proximity : 0.0;
      this.tramMotorGain.gain.setTargetAtTime(targetG, now, 0.12);
      this.tramMotorOsc.frequency.setTargetAtTime(58 + speedNorm * 135, now, 0.12);
    }
    if (active) {
      this.tramClackTimer -= dt * (0.45 + speedNorm * 1.9);
      if (this.tramClackTimer <= 0) {
        this._playRailClack(proximity * (0.10 + 0.16 * speedNorm));
        this.tramClackTimer = 0.72 + Math.random() * 0.16;
      }
    }
  }

  _playRailClack(vol = 0.18) {
    if (!this.sharedNoiseBuf || !this._acquireVoice(0.20)) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Double steel rail-joint clack ("ga-tan / go-ton") using shared zero-GC noise buffer
    [0, 0.11].forEach((off, idx) => {
      const t = now + off;
      const src = ctx.createBufferSource();
      src.buffer = this.sharedNoiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = idx === 0 ? 520 : 410;
      flt.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(t, idx * 0.15, 0.07);
    });
  }

  playTramBell(proximity = 1.0) {
    if (!this.started || !this.ctx || this.muted || proximity < 0.04) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Classic Soviet tram twin brass bell ("chin-chin!")
    [0.0, 0.24].forEach((off) => {
      [1180, 2340].forEach((freq, hi) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime((hi ? 0.09 : 0.16) * proximity, now + off);
        g.gain.exponentialRampToValueAtTime(0.0005, now + off + 0.42);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + off);
        osc.stop(now + off + 0.45);
      });
    });
  }

  playTramDoor(opening = true, proximity = 1.0) {
    if (!this.started || !this.ctx || this.muted || proximity < 0.04) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Pneumatic air hiss + sliding door mechanical latch
    const dur = 0.58;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      ch[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.55;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(opening ? 1850 : 1250, now);
    flt.frequency.linearRampToValueAtTime(opening ? 950 : 620, now + dur);
    flt.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.value = 0.20 * proximity;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(now);

    const clunk = ctx.createOscillator();
    const cg = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(opening ? 130 : 92, now + (opening ? 0.04 : 0.52));
    clunk.frequency.exponentialRampToValueAtTime(42, now + (opening ? 0.18 : 0.66));
    cg.gain.setValueAtTime(0.22 * proximity, now + (opening ? 0.04 : 0.52));
    cg.gain.exponentialRampToValueAtTime(0.001, now + (opening ? 0.19 : 0.68));
    clunk.connect(cg);
    cg.connect(this.master);
    clunk.start(now + (opening ? 0.04 : 0.52));
    clunk.stop(now + (opening ? 0.20 : 0.70));
  }

  updateElevatorAudio(moving = false) {
    if (!this.started || !this.ctx || !this.elevMotorGain) return;
    const now = this.ctx.currentTime;
    const target = (!this.muted && moving) ? 0.11 : 0.0;
    this.elevMotorGain.gain.setTargetAtTime(target, now, 0.14);
  }

  playElevatorDoor(opening = true) {
    this.playTramDoor(opening, 0.75);
  }

  playElevatorChime() {
    if (!this.started || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [660, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.14, now + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.18 + 0.52);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.55);
    });
  }
}
