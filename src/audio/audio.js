/**
 * Procedural sound for the coin oracle. No audio files — every clink is
 * synthesised, so the page weighs almost nothing and never waits on a fetch.
 */
class OracleAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambient = null;
    this.muted = false;
    this.ready = false;
    this.noiseBuffer = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0.0001 : 0.62;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.knee.value = 26;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.35;

    this.master.connect(compressor);
    compressor.connect(ctx.destination);

    this.noiseBuffer = this.makeNoise(2.4);
    this.startAmbient();
    this.ready = true;

    if (ctx.state === 'suspended') ctx.resume();
  }

  makeNoise(seconds) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  startAmbient() {
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.connect(this.master);
    this.ambient = bus;

    // A slow, warm room tone.
    const drone = ctx.createGain();
    drone.gain.value = 0.055;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 240;
    lowpass.Q.value = 0.4;
    drone.connect(lowpass);
    lowpass.connect(bus);

    for (const [freq, gain, detune] of [
      [55, 0.5, -4],
      [82.5, 0.28, 6],
      [110, 0.14, -9],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g);
      g.connect(drone);
      osc.start();
    }

    // Air around the altar.
    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 420;
    airFilter.Q.value = 0.5;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.045;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(bus);
    air.start();

    // Slow swell so the room never feels frozen.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain);
    lfoGain.connect(airGain.gain);
    lfo.start();

    bus.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 6);
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
    this.master.gain.exponentialRampToValueAtTime(muted ? 0.0001 : 0.62, now + 0.45);
    if (!muted && this.ctx.state === 'suspended') this.ctx.resume();
  }

  panner(pan = 0) {
    const ctx = this.ctx;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      return p;
    }
    return ctx.createGain();
  }

  playShake() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.32);
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    const p = this.panner(0.15);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(p);
    p.connect(this.master);
    src.start(now);
    src.stop(now + 0.4);

    for (let i = 0; i < 3; i += 1) {
      this.tick(1700 + Math.random() * 1600, 0.035, 0.035 + i * 0.05, 0.3);
    }
  }

  tick(freq, gainValue, delay = 0, pan = 0, decay = 0.06) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    const p = this.panner(pan);
    osc.connect(gain);
    gain.connect(p);
    p.connect(this.master);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }

  playClink(intensity = 1, pan = 0) {
    if (!this.ready) return;
    if (this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.01;
    const p = this.panner(pan);
    p.connect(this.master);

    const base = 980 + Math.random() * 520;
    const ratios = [1, 1.51, 2.09, 2.71, 3.42, 4.31];
    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.type = i > 3 ? 'sine' : 'triangle';
      osc.frequency.value = base * ratio * (1 + (Math.random() - 0.5) * 0.012);
      const gain = ctx.createGain();
      const peak = (0.09 / (i * 0.55 + 1)) * intensity;
      const life = (0.52 - i * 0.055) * (0.75 + Math.random() * 0.5);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.002), now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + life);
      osc.connect(gain);
      gain.connect(p);
      osc.start(now);
      osc.stop(now + life + 0.05);
    });

    // A short metallic scrape on contact.
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.055 * intensity, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(p);
    src.start(now);
    src.stop(now + 0.09);
  }

  playThud(pan = 0) {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.2);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    const p = this.panner(pan);
    osc.connect(gain);
    gain.connect(p);
    p.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playLine(changing = false) {
    if (!this.ready || this.muted) return;
    const notes = changing ? [523.25, 622.25, 783.99] : [523.25, 783.99];
    notes.forEach((freq, i) => {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.04 + i * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      const p = this.panner(i % 2 ? 0.18 : -0.12);
      osc.connect(gain);
      gain.connect(p);
      p.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.7);
    });
  }

  playSeal() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.02;
    const p = this.panner(0);
    p.connect(this.master);
    const partials = [61.7, 92.5, 123.5, 185, 246.9, 329.6];
    partials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11 / (i * 0.7 + 1), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2 - i * 0.2);
      osc.connect(gain);
      gain.connect(p);
      osc.start(now);
      osc.stop(now + 3.3);
    });
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.09, now + 0.1);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(p);
    src.start(now);
    src.stop(now + 1.5);
  }

  playReset() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(196, now + 0.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 1);
  }
}

export const audio = new OracleAudio();
