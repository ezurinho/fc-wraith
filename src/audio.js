// All sound is made in the browser with WebAudio. No audio files needed.

const BPM = 124;
const STEP = 60 / BPM / 4;
const CHORDS = [
  { root: 45, notes: [57, 60, 64, 69] }, // A minor
  { root: 41, notes: [53, 57, 60, 65] }, // F major
  { root: 48, notes: [60, 64, 67, 72] }, // C major
  { root: 43, notes: [55, 59, 62, 67] }, // G major
];
const BASS_PAT = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 0, 12, 7, 12];
const ARP_PAT = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2];

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Mixer: each slider goes from 0 to 100 and scales the base gain of its bus.
export const MIX_KEYS = ['music', 'crowd', 'sfx'];
export const MIX_DEFAULTS = { music: 100, crowd: 100, sfx: 100 };
export const MIX_BASE = { music: 0.42, crowd: 0.55, sfx: 0.9 };
export const GOAL_JINGLE = [72, 76, 79, 84];

export function clampVolume(v) {
  if (v === null || v === undefined || v === '') return 100;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, n));
}

export function normalizeVolumes(v) {
  const out = { ...MIX_DEFAULTS };
  if (v && typeof v === 'object') {
    for (const k of MIX_KEYS) if (v[k] !== undefined) out[k] = clampVolume(v[k]);
  }
  return out;
}

export function busGain(base, pct) {
  return base * (clampVolume(pct) / 100);
}

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volumes = { ...MIX_DEFAULTS };
    this.musicMode = 'off';
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.crowdLevel = 0.2;
    this.crowdTarget = 0.2;
    this.crowdNodes = null;
    this.rainNodes = null;
    this.windNodes = null;
    this.ready = false;
  }

  ensure() {
    if (this.ctx) return true;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try {
      this.ctx = new AC();
    } catch (e) {
      return false;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = busGain(MIX_BASE.music, this.volumes.music);
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = busGain(MIX_BASE.sfx, this.volumes.sfx);
    this.sfxBus.connect(this.master);
    this.crowdBus = ctx.createGain();
    this.crowdBus.gain.value = busGain(MIX_BASE.crowd, this.volumes.crowd);
    this.crowdBus.connect(this.master);

    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // reverb
    const irLen = Math.floor(ctx.sampleRate * 2.0);
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < irLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.22;
    this.reverb.connect(this.wet);
    this.wet.connect(this.master);

    this.ready = true;
    return true;
  }

  resume() {
    if (!this.ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  setVolumes(v) {
    const next = { ...this.volumes };
    if (v && typeof v === 'object') for (const k of MIX_KEYS) if (v[k] !== undefined) next[k] = v[k];
    this.volumes = normalizeVolumes(next);
    this.applyVolumes();
    return this.volumes;
  }

  setVolume(name, pct) {
    if (!MIX_KEYS.includes(name)) return this.volumes;
    return this.setVolumes({ [name]: pct });
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(busGain(MIX_BASE.music, this.volumes.music), t, 0.03);
    if (this.crowdBus) this.crowdBus.gain.setTargetAtTime(busGain(MIX_BASE.crowd, this.volumes.crowd), t, 0.03);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(busGain(MIX_BASE.sfx, this.volumes.sfx), t, 0.03);
  }

  // ---------- small helpers ----------
  env(gainNode, t, a, d, peak, sustain = 0.0001) {
    const g = gainNode.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d);
  }

  tone({ freq, freqEnd, type = 'sine', dur = 0.2, gain = 0.2, attack = 0.005, when = 0, bus = null, filter = null, filterEnd = null, q = 1, send = 0, detune = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
    if (detune) o.detune.value = detune;
    const g = ctx.createGain();
    this.env(g, t, attack, dur, gain);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filter, t);
      if (filterEnd) f.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
      f.Q.value = q;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(bus || this.sfxBus);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s);
      s.connect(this.reverb);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise({ dur = 0.2, gain = 0.2, type = 'bandpass', freq = 1000, freqEnd = null, q = 1, attack = 0.005, when = 0, bus = null, send = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, attack, dur, gain);
    src.connect(f);
    f.connect(g);
    g.connect(bus || this.sfxBus);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s);
      s.connect(this.reverb);
    }
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  }

  // ---------- sound effects ----------
  ui() { this.tone({ freq: 760, freqEnd: 620, type: 'sine', dur: 0.07, gain: 0.12 }); }
  uiBig() {
    this.tone({ freq: 420, freqEnd: 620, type: 'triangle', dur: 0.12, gain: 0.16 });
    this.tone({ freq: 840, freqEnd: 1240, type: 'sine', dur: 0.16, gain: 0.1, when: 0.05 });
  }
  countdown(go) {
    if (go) {
      this.tone({ freq: 990, type: 'square', dur: 0.28, gain: 0.12, filter: 2400 });
      this.tone({ freq: 1320, type: 'sine', dur: 0.3, gain: 0.1 });
    } else {
      this.tone({ freq: 660, type: 'square', dur: 0.12, gain: 0.1, filter: 2000 });
    }
  }
  whistle(kind = 'short') {
    const blasts = kind === 'final' ? [[0, 0.22], [0.3, 0.22], [0.6, 0.7]] : kind === 'long' ? [[0, 0.7]] : [[0, 0.3]];
    for (const [when, dur] of blasts) {
      const ctx = this.ctx;
      if (!ctx) return;
      const t = ctx.currentTime + when;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
      g.gain.setValueAtTime(0.22, t + dur - 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      g.connect(this.sfxBus);
      const s = ctx.createGain();
      s.gain.value = 0.25;
      g.connect(s);
      s.connect(this.reverb);
      for (const [f, det] of [[2080, 0], [2360, 18]]) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = det;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 36;
        const lg = ctx.createGain();
        lg.gain.value = 55;
        lfo.connect(lg);
        lg.connect(o.frequency);
        o.connect(g);
        o.start(t); lfo.start(t);
        o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
      }
      this.noise({ dur, gain: 0.06, type: 'bandpass', freq: 2600, q: 3, when, attack: 0.01 });
    }
  }
  kick(power = 0.7) {
    this.tone({ freq: 150, freqEnd: 46, type: 'sine', dur: 0.13, gain: 0.45 + power * 0.35 });
    this.noise({ dur: 0.03, gain: 0.18 + power * 0.15, type: 'highpass', freq: 1400 });
  }
  pass() {
    this.tone({ freq: 120, freqEnd: 55, type: 'sine', dur: 0.09, gain: 0.3 });
    this.noise({ dur: 0.025, gain: 0.1, type: 'highpass', freq: 1200 });
  }
  oneTwo() {
    this.tone({ freq: 540, freqEnd: 720, type: 'triangle', dur: 0.07, gain: 0.12 });
    this.tone({ freq: 720, freqEnd: 960, type: 'triangle', dur: 0.08, gain: 0.1, when: 0.07 });
  }
  bounce(power = 0.4) {
    this.tone({ freq: 95, freqEnd: 50, type: 'sine', dur: 0.08, gain: 0.12 + power * 0.25 });
  }
  wall(power = 0.4) {
    this.tone({ freq: 110, freqEnd: 48, type: 'sine', dur: 0.12, gain: 0.15 + power * 0.3 });
    this.noise({ dur: 0.08, gain: 0.08 + power * 0.12, type: 'bandpass', freq: 240, q: 1.2 });
  }
  post() {
    for (const [f, g] of [[540, 0.22], [870, 0.16], [1310, 0.1]]) {
      this.tone({ freq: f, type: 'sine', dur: 0.55, gain: g, send: 0.4 });
    }
    this.noise({ dur: 0.03, gain: 0.2, type: 'highpass', freq: 2000 });
  }
  save() {
    this.noise({ dur: 0.14, gain: 0.3, type: 'lowpass', freq: 520 });
    this.tone({ freq: 100, freqEnd: 55, type: 'sine', dur: 0.12, gain: 0.3 });
  }
  tackle() {
    this.noise({ dur: 0.16, gain: 0.22, type: 'bandpass', freq: 320, q: 0.9 });
    this.tone({ freq: 85, freqEnd: 45, type: 'sine', dur: 0.14, gain: 0.3 });
  }
  slide() {
    this.noise({ dur: 0.3, gain: 0.12, type: 'bandpass', freq: 900, freqEnd: 400, q: 0.8 });
  }
  crowdOoh() {
    this.noise({ dur: 0.9, gain: 0.2, type: 'bandpass', freq: 520, freqEnd: 760, q: 0.7, attack: 0.15, bus: this.crowdBus, send: 0.3 });
  }
  crowdBoo() {
    this.noise({ dur: 1.1, gain: 0.22, type: 'bandpass', freq: 300, freqEnd: 190, q: 0.9, attack: 0.12, bus: this.crowdBus, send: 0.3 });
  }
  crowdAww() {
    this.noise({ dur: 0.85, gain: 0.18, type: 'bandpass', freq: 460, freqEnd: 250, q: 0.8, attack: 0.12, bus: this.crowdBus, send: 0.3 });
  }
  chant(kind = 'clap') {
    if (!this.ctx) return;
    if (kind === 'hey') {
      for (let i = 0; i < 2; i++) {
        this.noise({ dur: 0.5, gain: 0.16, type: 'bandpass', freq: 420, freqEnd: 300, q: 1.2, attack: 0.08, when: i * 0.62, bus: this.crowdBus, send: 0.3 });
        this.tone({ freq: 196, freqEnd: 165, type: 'sawtooth', dur: 0.42, gain: 0.05, attack: 0.08, when: i * 0.62, bus: this.crowdBus, filter: 700, send: 0.4 });
      }
      return;
    }
    for (let i = 0; i < 4; i++) {
      this.noise({ dur: 0.06, gain: 0.2, type: 'bandpass', freq: 1500 + (i % 2) * 250, q: 1.4, when: i * 0.3, bus: this.crowdBus, send: 0.25 });
      this.noise({ dur: 0.05, gain: 0.12, type: 'highpass', freq: 2600, when: i * 0.3 + 0.01, bus: this.crowdBus });
    }
    this.noise({ dur: 1.3, gain: 0.1, type: 'bandpass', freq: 520, q: 0.7, attack: 0.3, bus: this.crowdBus });
  }
  goalJingle() {
    let when = 0.25;
    for (const n of GOAL_JINGLE) {
      this.tone({ freq: midi(n), type: 'triangle', dur: 0.2, gain: 0.18, when, send: 0.45 });
      this.tone({ freq: midi(n - 12), type: 'square', dur: 0.18, gain: 0.06, when, filter: 1400, send: 0.3 });
      when += 0.14;
    }
  }
  goal() {
    // horn
    for (const [f, g] of [[110, 0.2], [165, 0.16], [220, 0.14]]) {
      this.tone({ freq: f, type: 'sawtooth', dur: 1.5, gain: g, attack: 0.04, filter: 760, send: 0.4 });
    }
    this.goalJingle();
    // crowd roar
    this.noise({ dur: 3.2, gain: 0.55, type: 'bandpass', freq: 700, freqEnd: 1300, q: 0.6, attack: 0.25, bus: this.crowdBus, send: 0.5 });
    this.noise({ dur: 2.4, gain: 0.3, type: 'highpass', freq: 1800, attack: 0.3, bus: this.crowdBus });
  }
  fulltimeCheer() {
    this.noise({ dur: 2.4, gain: 0.35, type: 'bandpass', freq: 800, q: 0.6, attack: 0.2, bus: this.crowdBus, send: 0.4 });
  }

  // ---------- crowd loop ----------
  startCrowd() {
    if (!this.ctx || this.crowdNodes) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 480;
    f.Q.value = 0.55;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    src.connect(f);
    f.connect(g);
    g.connect(this.crowdBus);
    src.start();
    this.crowdNodes = { src, f, g };
    g.gain.setTargetAtTime(0.22, ctx.currentTime, 0.8);
  }
  stopCrowd() {
    if (!this.crowdNodes) return;
    const { src, g } = this.crowdNodes;
    g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
    try { src.stop(this.ctx.currentTime + 1.5); } catch (e) { /* ignore */ }
    this.crowdNodes = null;
  }
  setCrowd(level) {
    this.crowdTarget = Math.max(0.08, Math.min(1, level));
  }
  startRain() {
    if (!this.ctx || this.rainNodes) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.crowdBus);
    src.start();
    this.rainNodes = { src, g };
    g.gain.setTargetAtTime(0.16, ctx.currentTime, 0.8);
  }
  stopRain() {
    if (!this.rainNodes) return;
    const { src, g } = this.rainNodes;
    g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
    try { src.stop(this.ctx.currentTime + 1.5); } catch (e) { /* ignore */ }
    this.rainNodes = null;
  }
  startWind() {
    if (!this.ctx || this.windNodes) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.035;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.crowdBus);
    src.start();
    lfo.start();
    this.windNodes = { src, g, lfo };
    g.gain.setTargetAtTime(0.09, ctx.currentTime, 1.2);
  }
  stopWind() {
    if (!this.windNodes) return;
    const { src, g, lfo } = this.windNodes;
    g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
    try { src.stop(this.ctx.currentTime + 1.5); lfo.stop(this.ctx.currentTime + 1.5); } catch (e) { /* ignore */ }
    this.windNodes = null;
  }
  update(dt) {
    this.crowdLevel += (this.crowdTarget - this.crowdLevel) * Math.min(1, dt * 2);
    if (this.crowdNodes && this.ctx) {
      const g = 0.12 + this.crowdLevel * 0.42;
      this.crowdNodes.g.gain.setTargetAtTime(g, this.ctx.currentTime, 0.25);
      this.crowdNodes.f.frequency.setTargetAtTime(420 + this.crowdLevel * 520, this.ctx.currentTime, 0.3);
    }
  }

  // ---------- music ----------
  setMusic(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (mode === 'off') {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      return;
    }
    if (!this.ensure()) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    if (!this.timer) {
      this.timer = setInterval(() => this.schedule(), 25);
    }
  }

  schedule() {
    if (!this.ctx || this.musicMode === 'off') return;
    const now = this.ctx.currentTime;
    while (this.nextTime < now + 0.16) {
      this.playStep(this.step, this.nextTime);
      this.step = (this.step + 1) % 64;
      this.nextTime += STEP;
    }
  }

  playStep(step, t) {
    const ctx = this.ctx;
    const bar = Math.floor(step / 16) % 4;
    const s = step % 16;
    const chord = CHORDS[bar];
    const full = this.musicMode === 'menu';
    const when = Math.max(0, t - ctx.currentTime);
    const bus = this.musicBus;

    // kick
    if (s % 4 === 0) {
      this.tone({ freq: 150, freqEnd: 44, type: 'sine', dur: 0.2, gain: full ? 0.5 : 0.3, when, bus });
    }
    // snare / clap
    if (full && (s === 4 || s === 12)) {
      this.noise({ dur: 0.14, gain: 0.22, type: 'bandpass', freq: 1900, q: 0.8, when, bus, send: 0.25 });
      this.tone({ freq: 190, freqEnd: 120, type: 'triangle', dur: 0.09, gain: 0.12, when, bus });
    }
    // hats
    if (s % 2 === 0) {
      this.noise({ dur: s % 4 === 2 ? 0.07 : 0.035, gain: full ? 0.09 : 0.05, type: 'highpass', freq: 7200, when, bus });
    }
    // bass
    if (full || s % 2 === 0) {
      const n = chord.root + BASS_PAT[s];
      this.tone({ freq: midi(n), type: 'sawtooth', dur: STEP * 0.92, gain: full ? 0.22 : 0.14, when, bus, filter: 420, filterEnd: 180, q: 2 });
    }
    if (!full) return;
    // chord stabs
    if (s === 0 || s === 6 || s === 10) {
      for (const n of chord.notes) {
        this.tone({ freq: midi(n), type: 'sawtooth', dur: 0.26, gain: 0.055, when, bus, filter: 1900, filterEnd: 700, q: 1, detune: (Math.random() - 0.5) * 14, send: 0.2 });
      }
    }
    // lead arp
    const arpNote = chord.notes[ARP_PAT[s]] + (s % 8 >= 4 ? 12 : 0);
    this.tone({ freq: midi(arpNote), type: 'triangle', dur: STEP * 0.85, gain: 0.075, when, bus, send: 0.35 });
    if (s % 4 === 2) {
      this.tone({ freq: midi(arpNote + 12), type: 'sine', dur: STEP * 0.6, gain: 0.035, when, bus, send: 0.4 });
    }
  }
}
