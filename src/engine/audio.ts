/** Procedural audio (no files needed yet). Must be started from a user tap, as mobile browsers require. */
export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private windFilter?: BiquadFilterNode;
  private droneGain?: GainNode;
  muted = false;

  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(ctx.destination);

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
  }

  ambience(kind: 'camp' | 'woods' | 'cave'): void {
    if (!this.ctx || !this.windFilter || !this.droneGain) return;
    const t = this.ctx.currentTime + 1.5;
    const cfg = { camp: [600, 0.025], woods: [350, 0.05], cave: [180, 0.09] }[kind];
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
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.7;
  }
}
