import type { Cond, Light, Scene, Shape } from './types';

export const W = 320, H = 180;           // internal resolution: scaled up for the chunky pixel look
const FPS_MS = 66;                       // ~15 fps, like a tired old tape

const hex = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (c: string, a: number): string => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
const mix = (a: string, b: string, t: number): string => {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
};
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Draws the scene at low resolution, lights it, then applies the VHS look. */
export class Renderer {
  readonly canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
  private light = document.createElement('canvas');
  private lctx = this.light.getContext('2d')!;
  private scene?: Scene;
  private ptr = { x: W * 0.55, y: H * 0.6 };
  check: (c?: Cond) => boolean = () => true;
  flashOn: () => boolean = () => false;

  constructor() {
    this.canvas.width = this.light.width = W;
    this.canvas.height = this.light.height = H;
    this.canvas.className = 'layer scene';
  }

  setScene(s: Scene): void { this.scene = s; }

  /** Pointer in stage-relative 0..1 coordinates. */
  setPointer(nx: number, ny: number): void { this.ptr = { x: nx * W, y: ny * H }; }

  start(): void {
    let last = 0;
    const loop = (now: number): void => {
      if (now - last >= FPS_MS) { last = now; this.draw(now / 1000); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private bands(y0: number, y1: number, a: string, b: string, n: number): void {
    const top = (y0 / 100) * H, hgt = ((y1 - y0) / 100) * H;
    for (let i = 0; i < n; i++) {
      this.ctx.fillStyle = mix(a, b, i / (n - 1));
      this.ctx.fillRect(0, Math.floor(top + (hgt * i) / n), W, Math.ceil(hgt / n) + 1);
    }
  }

  private shape(s: Shape): void {
    const c = this.ctx;
    const x = Math.round((s.x / 100) * W), y = Math.round((s.y / 100) * H);
    const w = Math.round((s.w / 100) * W), h = Math.round((s.h / 100) * H);
    c.fillStyle = s.c;
    if (s.k === 'rect') c.fillRect(x, y, w, h);
    else if (s.k === 'ell') { c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); c.fill(); }
    else if (s.k === 'tri') this.tri(x, y, w, h);
    else { // pine: three stacked tiers and a trunk
      c.fillRect(x + Math.floor(w * 0.45), y + Math.floor(h * 0.8), Math.max(2, Math.floor(w * 0.1)), Math.ceil(h * 0.2));
      for (let i = 0; i < 3; i++) {
        const tw = Math.round(w * (0.5 + 0.25 * i));
        this.tri(x + Math.round((w - tw) / 2), y + Math.round(h * 0.26 * i), tw, Math.round(h * 0.44));
      }
    }
    if (s.hi) { c.fillStyle = s.hi; if (s.k === 'rect') c.fillRect(x, y, w, 1); else if (s.k === 'tri') c.fillRect(x + Math.floor(w / 2), y, 1, 1); }
  }

  private tri(x: number, y: number, w: number, h: number): void {
    const c = this.ctx;
    c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
  }

  /** Light as stepped rings: gives a pixel-art falloff instead of a smooth gradient. */
  private pool(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, style: (a: number) => string, i: number): void {
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      ctx.fillStyle = style(i / steps);
      ctx.beginPath(); ctx.arc(cx, cy, r * (1 - k / steps), 0, Math.PI * 2); ctx.fill();
    }
  }

  private draw(t: number): void {
    const s = this.scene; if (!s) return;
    const c = this.ctx;
    c.globalCompositeOperation = 'source-over';

    this.bands(0, s.horizon, s.sky[0], s.sky[1], 14);
    this.bands(s.horizon, 100, s.ground[0], s.ground[1], 12);
    if (s.stars) {
      const r = rng(7);
      for (let i = 0; i < 45; i++) {
        const x = Math.floor(r() * W), y = Math.floor(r() * H * (s.horizon / 100) * 0.8), ph = r() * 6;
        c.fillStyle = `rgba(220,230,255,${0.35 + 0.35 * Math.sin(t * 1.5 + ph)})`; c.fillRect(x, y, 1, 1);
      }
    }
    for (const sh of s.shapes) if (this.check(sh.when)) this.shape(sh);

    if (s.fog) for (let i = 0; i < 3; i++) {
      const x = ((t * (3 + i * 2) + i * 110) % (W + 160)) - 80;
      c.fillStyle = `rgba(150,170,190,${0.09 * s.fog})`;
      c.beginPath(); c.ellipse(x, H * (0.52 + i * 0.12), 90, 11 + i * 3, 0, 0, Math.PI * 2); c.fill();
    }

    // lighting: lay darkness down, then cut pools of light out of it
    const lights: Light[] = s.lights.filter((l) => this.check(l.when));
    if (this.flashOn()) lights.push({ x: (this.ptr.x / W) * 100, y: (this.ptr.y / H) * 100, r: 24, color: '#fff0b8', i: 1 });
    const l = this.lctx;
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
    l.fillStyle = s.ambient; l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out';
    const wob = (ll: Light) => (ll.kind === 'fire' ? 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.random() : ll.r === 24 ? 1 + 0.015 * Math.sin(t * 40) : 1);
    for (const ll of lights) this.pool(l, (ll.x / 100) * W, (ll.y / 100) * H, (ll.r / 100) * W * wob(ll), (a) => `rgba(0,0,0,${a * 1.1})`, ll.i);
    c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = 'lighter';
    for (const ll of lights) this.pool(c, (ll.x / 100) * W, (ll.y / 100) * H, (ll.r / 100) * W * 0.8 * wob(ll), (a) => rgba(ll.color, a * 0.22), ll.i);
    c.globalCompositeOperation = 'source-over';

    this.vhs();
  }

  private vhs(): void {
    const c = this.ctx;
    if (Math.random() < 0.05) { // tracking glitch: a band of the picture slips sideways
      const y = Math.floor(Math.random() * (H - 12)), hgt = 3 + Math.floor(Math.random() * 9), dx = Math.floor(Math.random() * 16 - 8);
      c.drawImage(this.canvas, 0, y, W, hgt, dx, y, W, hgt);
    }
    const img = c.getImageData(0, 0, W, H), src = img.data, out = new Uint8ClampedArray(src);
    for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) { // RGB split: red leans left, blue leans right
      const i = (y * W + x) * 4;
      out[i] = src[i - 4]; out[i + 2] = src[i + 6];
    }
    img.data.set(out); c.putImageData(img, 0, 0);
    c.fillStyle = 'rgba(255,255,255,.25)'; // head-switching noise along the bottom edge
    for (let x = 0; x < W; x += 2) if (Math.random() < 0.18) c.fillRect(x, H - 1 - Math.floor(Math.random() * 2), 1 + Math.floor(Math.random() * 6), 1);
  }
}
