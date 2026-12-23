/** Procedural audio (no files needed yet). Must be started from a user tap, as mobile browsers require. */
export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private windFilter?: BiquadFilterNode;
  private droneGain?: GainNode;
  private dissGain?: GainNode;
  private toneGain?: GainNode;
  private tone?: OscillatorNode;
  private beatTimer?: number;
  private batTimer?: number;
  private level = 0;
  muted = false;
  private beds: HTMLAudioElement[] = [];
  private bedGain: GainNode[] = [];

  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(ctx.destination);

    // licensed music beds (CC0, see CREDITS.md): a calm one that gives way to a darker one as tension rises
    const base = import.meta.env.BASE_URL;
    for (const [i, f] of ['audio/ambient_horror_track01.ogg', 'audio/paranoid_truth.mp3'].entries()) {
      const a = new Audio(base + f); a.loop = true; a.volume = 0; this.beds[i] = a;
      ctx.createMediaElementSource(a).connect(this.bedGain[i] = ctx.createGain()); this.bedGain[i].gain.value = i === 0 ? 0.5 : 0; this.bedGain[i].connect(this.master);
      void a.play().catch(() => undefined); a.volume = 1;
    }

    // wind: looped filtered noise with a slow swell
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 500;
    const windGain = ctx.createGain(); windGain.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(windGain.gain);
    noise.connect(this.windFilter).connect(windGain).connect(this.master);

    // drone: two close low sines beating against each other
    this.droneGain = ctx.createGain(); this.droneGain.gain.value = 0.03;
    for (const f of [55, 57.3]) {
      const o = ctx.createOscillator(); o.frequency.value = f; o.connect(this.droneGain);
      o.start();
    }
    this.droneGain.connect(this.master);
    noise.start(); lfo.start();

    // the score: a rotten low tritone plus one thin, wavering high note. Both are silent until tension() raises them.
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 320;
    this.dissGain = ctx.createGain(); this.dissGain.gain.value = 0;
    for (const f of [73.4, 103.8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(low); o.start(); }
    low.connect(this.dissGain).connect(this.master);
    this.tone = ctx.createOscillator(); this.tone.frequency.value = 622;
    const vib = ctx.createOscillator(); vib.frequency.value = 5.5;
    const vibAmt = ctx.createGain(); vibAmt.gain.value = 6;
    vib.connect(vibAmt).connect(this.tone.frequency);
    this.toneGain = ctx.createGain(); this.toneGain.gain.value = 0;
    this.tone.connect(this.toneGain).connect(this.master);
    this.tone.start(); vib.start();
  }

  /** 0 = calm, 1 = unbearable. Raises the drone, the thin note and the heartbeat. */
  tension(level: number): void {
    this.level = level;
    clearTimeout(this.beatTimer); this.beatTimer = undefined;
    if (this.ctx && this.dissGain && this.toneGain && this.tone) {
      const t = this.ctx.currentTime + 2.5;
      this.dissGain.gain.linearRampToValueAtTime(level * 0.16, t);
      this.toneGain.gain.linearRampToValueAtTime(level * level * 0.05, t);
      this.tone.frequency.linearRampToValueAtTime(600 + 380 * level, t);
    }
    if (this.ctx && this.bedGain[0]) {
      const t = this.ctx.currentTime + 3;
      this.bedGain[0].gain.linearRampToValueAtTime(0.55 * (1 - level * 0.8), t);
      this.bedGain[1].gain.linearRampToValueAtTime(Math.min(0.7, level * 0.9), t);
    }
    if (level > 0.2) {
      const loop = (): void => {
        this.thump();
        this.beatTimer = window.setTimeout(loop, (1300 - 750 * this.level) );
      };
      this.beatTimer = window.setTimeout(loop, 600) as unknown as number;
    }
  }

  private thump(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    for (const d of [0, 0.16]) {
      const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(0.3 * (0.4 + this.level * 0.6), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.2);
    }
  }

  /** Bats: short, very high chirps from random places around you. */
  bats(on: boolean): void {
    clearTimeout(this.batTimer); this.batTimer = undefined;
    if (!on) return;
    const loop = (): void => {
      this.chirp();
      this.batTimer = window.setTimeout(loop, 250 + Math.random() * 1400) as unknown as number;
    };
    loop();
  }

  private chirp(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1;
    pan.connect(this.master);
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.09, o = ctx.createOscillator(), g = ctx.createGain();
      const f = 3800 + Math.random() * 1800;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.06);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.08);
    }
  }

  /** The exit scare: a thin, cracking wail, two sawtooth voices a hair apart, sliding upward. */
  shriek(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4;
    bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(2200, t + 1.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.08);
    g.gain.setValueAtTime(0.3, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); // cuts off, abruptly
    const trem = ctx.createOscillator(); trem.frequency.value = 17;
    const tg = ctx.createGain(); tg.gain.value = 0.12; trem.connect(tg).connect(g.gain);
    for (const [f0, f1] of [[620, 1250], [655, 1310]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 1.4);
      o.connect(bp); o.start(t); o.stop(t + 1.7);
    }
    bp.connect(g).connect(this.master); trem.start(t); trem.stop(t + 1.7);
    this.stinger();
  }

  /** Radio static that swells, then is cut dead. */
  static(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime, dur = 2.6;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * Math.sin(i / 900) ** 2);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(1200, t); bp.frequency.linearRampToValueAtTime(3200, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.35, t + dur - 0.05); g.gain.setValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(this.master); src.start(t);
  }

  /** A sense opening up: a slow breath in. */
  sense(kind: 'smell' | 'listen'): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(kind === 'smell' ? 400 : 1800, t); bp.frequency.exponentialRampToValueAtTime(kind === 'smell' ? 1400 : 500, t + 1.0);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    src.connect(bp).connect(g).connect(this.master); src.start(t);
  }

  /** A few footsteps on dirt. */
  steps(n = 4): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.27;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.13);
    }
  }

  // ───── the wet clicking motif: something nearby, in the dark ─────
  private clickTimer?: number;
  private clickLevel = 0;

  clicks(level: number): void {
    this.clickLevel = level;
    clearTimeout(this.clickTimer); this.clickTimer = undefined;
    if (level <= 0) return;
    const loop = (): void => {
      if (this.clickLevel <= 0) return;
      this.click();
      this.clickTimer = window.setTimeout(loop, (2600 - 2000 * this.clickLevel) * (0.6 + Math.random() * 0.9)) as unknown as number;
    };
    this.clickTimer = window.setTimeout(loop, 700) as unknown as number;
  }

  /** One wet click: a tongue-on-palate pop plus a smaller echo. */
  private click(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, vol = 0.05 + 0.13 * this.clickLevel;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.master);
    for (const [dt, k] of [[0, 1], [0.07 + Math.random() * 0.05, 0.5]] as const) {
      const t = ctx.currentTime + dt;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(900 + Math.random() * 400, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.05);
      g.gain.setValueAtTime(vol * k, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.07);
      const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      n.buffer = b;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 5;
      const ng = ctx.createGain(); ng.gain.value = vol * 0.6 * k;
      n.connect(bp).connect(ng).connect(pan); n.start(t);
    }
  }

  /** A short, ragged cry: under a second, never longer. */
  cry(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (const det of [1, 1.013]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(380 * det, t); o.frequency.exponentialRampToValueAtTime(900 * det, t + 0.25); o.frequency.exponentialRampToValueAtTime(300 * det, t + 0.7);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.8);
    }
  }

  /** Tyres screaming, then a heavy thump as the car stops. */
  brake(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 1.3, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 6;
    hp.frequency.setValueAtTime(2600, t); hp.frequency.exponentialRampToValueAtTime(700, t + 1.1);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(hp).connect(g).connect(this.master); src.start(t);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(90, t + 1.1); o.frequency.exponentialRampToValueAtTime(30, t + 1.5);
    og.gain.setValueAtTime(0.0001, t); og.gain.setValueAtTime(0.5, t + 1.1); og.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    o.connect(og).connect(this.master); o.start(t); o.stop(t + 1.7);
  }

  /** The high ringing silence after a shock. */
  ring(): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = 3150;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 4.6);
  }

  ambience(kind: 'camp' | 'woods' | 'cave' | 'house' | 'car'): void {
    if (!this.ctx || !this.windFilter || !this.droneGain) return;
    const t = this.ctx.currentTime + 1.5;
    const cfg = { camp: [600, 0.025], woods: [350, 0.05], cave: [160, 0.06], house: [140, 0.004], car: [1100, 0.09] }[kind];
    this.windFilter.frequency.linearRampToValueAtTime(cfg[0], t);
    this.droneGain.gain.linearRampToValueAtTime(cfg[1], t);
  }

  blip(freq = 660): void {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = freq; g.gain.setValueAtTime(0.15, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
    o.connect(g).connect(this.master); o.start(); o.stop(this.ctx.currentTime + 0.2);
  }

  stinger(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(40, t + 1.2);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 1.4);
    const n = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    n.buffer = nb; const ng = ctx.createGain(); ng.gain.value = 0.5;
    n.connect(ng).connect(this.master); n.start(t);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.7;
  }
}
