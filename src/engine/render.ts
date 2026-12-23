import type { Cond, Layer, Light, Scene, Shape } from './types';

export let W = 320, H = 180;             // internal resolution: scaled up for the chunky pixel look (640x360 for hires scenes)
const BRIGHT = new URLSearchParams(location.search).has('bright'); // ?bright skips the darkness, for reviewing the art
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Bat wing frames, from the supplied cave art ('#' = body/wing, 'o' = body)
const BAT_UP = ['#.............#', '##...........##', '###.........###', '####..#.#..####', '.#############.', '..####ooo####..', '......ooo......', '.......o.......'];
const BAT_DOWN = ['.....#.#.......', '...#########...', '.#############.', '###.##ooo##.###', '##...#ooo#...##', '#.............#'];
const FPS_MS = 33;                       // ~30 fps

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

/** Draws the scene at low resolution and lights it. */
export class Renderer {
  readonly canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  private roadPhase = 0; private roadSpeed = 1; private lastT = 0;
  private shapeCache?: { key: string; cv: HTMLCanvasElement };
  private light = document.createElement('canvas');
  private lctx = this.light.getContext('2d')!;
  private scene?: Scene;
  private ptr = { x: 0.55, y: 0.6 };   // normalised 0..1
  check: (c?: Cond) => boolean = () => true;
  flashOn: () => boolean = () => false;

  constructor() {
    this.canvas.width = this.light.width = W;
    this.canvas.height = this.light.height = H;
    this.canvas.className = 'layer scene';
  }

  setScene(s: Scene): void {
    const nw = s.hires ? 640 : 320, nh = s.hires ? 360 : 180;
    if (nw !== W) {
      W = nw; H = nh;
      this.canvas.width = this.light.width = W; this.canvas.height = this.light.height = H;
      this.shapeCache = undefined;
    }
    this.scene = s;
  }

  /** Pointer in stage-relative 0..1 coordinates. */
  setPointer(nx: number, ny: number): void { this.ptr = { x: nx, y: ny }; }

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

  /** Shapes never move, so they are painted once per visible set and then blitted every frame. */
  private drawShapes(s: Scene): void {
    const key = s.id + W + s.shapes.map((sh) => (this.check(sh.when) ? 1 : 0)).join('');
    if (this.shapeCache?.key !== key) {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const main = this.ctx;
      this.ctx = cv.getContext('2d')!;
      for (const sh of s.shapes) if (this.check(sh.when)) this.shape(sh);
      this.ctx = main;
      this.shapeCache = { key, cv };
    }
    this.ctx.drawImage(this.shapeCache.cv, 0, 0);
  }

  /** Driving view: a perspective road with scrolling dashes and pines rushing past. Eases to a stop when the flag is set. */
  private drawRoad(road: NonNullable<Scene['road']>, t: number): void {
    const c = this.ctx, vx = W / 2, vy = H * 0.46, dt = Math.min(0.1, t - this.lastT); this.lastT = t;
    const target = road.stopFlag && this.check({ flags: [road.stopFlag] }) ? 0 : 1;
    this.roadSpeed += (target - this.roadSpeed) * Math.min(1, dt * (target === 0 ? 6 : 1.5));
    this.roadPhase += dt * 1.6 * this.roadSpeed;
    // the asphalt: widens toward the viewer
    for (let y = Math.ceil(vy); y < H; y++) {
      const z = (y - vy) / (H - vy), half = W * 0.012 + W * 0.62 * z;
      c.fillStyle = mix('#16171c', '#2a2b32', z); c.fillRect(Math.round(vx - half), y, Math.round(half * 2), 1);
      c.fillStyle = '#c8c0a0'; c.fillRect(Math.round(vx - half), y, 1 + Math.floor(z * 2), 1); c.fillRect(Math.round(vx + half) - 1 - Math.floor(z * 2), y, 1 + Math.floor(z * 2), 1); // edge lines
    }
    const N = 8;
    for (let i = 0; i < N; i++) { // centre dashes
      const z = ((i + this.roadPhase) % N) / N, zz = z * z, y = vy + (H - vy) * zz, h = 1 + 20 * zz, w = 1 + 6 * zz;
      c.fillStyle = '#d8c070'; c.fillRect(Math.round(vx - w / 2), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    }
    const M = 7;
    for (const side of [-1, 1]) for (let k = 0; k < M; k++) { // roadside pines, nearer = bigger and darker
      const z = ((k + this.roadPhase * 0.6 + (side > 0 ? 0.5 : 0)) % M) / M, zz = z * z;
      const bx = vx + side * (W * 0.03 + W * 0.7 * zz) , by = vy + (H - vy) * zz + 2, hh = 6 + 150 * zz, ww = hh * 0.42;
      c.fillStyle = mix('#2a3446', '#020304', zz);
      for (let tier = 0; tier < 3; tier++) {
        const ty = by - hh + (hh * 0.28) * tier, tw = ww * (0.55 + 0.25 * tier), th = hh * 0.46;
        c.beginPath(); c.moveTo(bx, ty); c.lineTo(bx + tw / 2, ty + th); c.lineTo(bx - tw / 2, ty + th); c.closePath(); c.fill();
      }
      c.fillRect(Math.round(bx - Math.max(1, ww * 0.06)), Math.round(by - hh * 0.2), Math.max(1, Math.round(ww * 0.12)), Math.round(hh * 0.2));
    }
  }

  private drawFlies([fx, fy, fr]: [number, number, number], t: number): void {
    const c = this.ctx, k = W / 320;
    for (let i = 0; i < 8; i++) {
      const a = t * (2 + i * 0.37) + i * 2.1, r = ((fr / 100) * W) * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + i)));
      const x = Math.round((fx / 100) * W + Math.cos(a) * r), y = Math.round((fy / 100) * H + Math.sin(a * 1.3) * r * 0.55);
      c.fillStyle = '#050505'; c.fillRect(x, y, Math.ceil(2 * k), Math.ceil(1.5 * k));
      if (Math.sin(t * 40 + i * 5) > 0.3) { c.fillStyle = 'rgba(200,210,220,.55)'; c.fillRect(x, y - Math.ceil(k), Math.ceil(2 * k), Math.ceil(k)); } // wing flicker
    }
  }

  /** Pixel-exact shapes: no anti-aliasing, with outline, lit top edge, shaded right side and speckle texture. */
  private shape(s: Shape): void {
    const c = this.ctx;
    const x = Math.round((s.x / 100) * W), y = Math.round((s.y / 100) * H);
    if (s.k === 'line') { // pixel line (Bresenham), 1px thick
      let ax = x, ay = y;
      const bx = Math.round(((s.x + s.w) / 100) * W), by = Math.round(((s.y + s.h) / 100) * H);
      const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
      let err = dx + dy;
      c.fillStyle = s.c;
      for (;;) {
        c.fillRect(ax, ay, 1, 1);
        if (ax === bx && ay === by) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; ax += sx; }
        if (e2 <= dx) { err += dx; ay += sy; }
      }
      return;
    }
    const w = Math.max(1, Math.round((s.w / 100) * W)), h = Math.max(1, Math.round((s.h / 100) * H));
    const inside = this.mask(s, x, y, w, h);
    const rnd = rng(x * 31 + y * 17 + w);
    const [x0, y0, x1, y1] = [x - 1, y - 1, x + w + 1, y + h + 1];
    for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      if (!inside(px, py)) {
        if (s.ol && (inside(px - 1, py) || inside(px + 1, py) || inside(px, py - 1) || inside(px, py + 1))) { c.fillStyle = s.ol; c.fillRect(px, py, 1, 1); }
        continue;
      }
      let col = s.c;
      if (s.sh && px - x > w * 0.62) col = s.sh;
      if (s.tex && rnd() < s.tex) col = s.sh ?? s.ol ?? '#000';
      if (s.hi && !inside(px, py - 1)) col = s.hi;
      else if (s.hi && !inside(px - 1, py) && px - x < w * 0.5) col = s.hi;
      c.fillStyle = col; c.fillRect(px, py, 1, 1);
    }
  }

  /** Returns a pixel-exact inside test for the shape's outline. */
  private mask(s: Shape, x: number, y: number, w: number, h: number): (px: number, py: number) => boolean {
    const cx = x + w / 2, cy = y + h / 2;
    switch (s.k) {
      case 'line': return () => false;
      case 'rect': return (px, py) => px >= x && px < x + w && py >= y && py < y + h;
      case 'ell': return (px, py) => ((px + 0.5 - cx) / (w / 2)) ** 2 + ((py + 0.5 - cy) / (h / 2)) ** 2 <= 1;
      case 'tri': return (px, py) => py >= y && py < y + h && Math.abs(px + 0.5 - cx) <= ((py - y + 1) / h) * (w / 2);
      case 'stal': return (px, py) => py >= y && py < y + h && Math.abs(px + 0.5 - cx) <= ((y + h - py) / h) * (w / 2);
      case 'pine': {
        const tiers = [0, 1, 2].map((i) => {
          const tw = Math.round(w * (0.5 + 0.25 * i)), tx = x + Math.round((w - tw) / 2), ty = y + Math.round(h * 0.26 * i), th = Math.round(h * 0.44);
          return (px: number, py: number) => py >= ty && py < ty + th && Math.abs(px + 0.5 - (tx + tw / 2)) <= ((py - ty + 1) / th) * (tw / 2);
        });
        const tx = x + Math.floor(w * 0.45), tw = Math.max(2, Math.floor(w * 0.1));
        return (px, py) => tiers.some((f) => f(px, py)) || (px >= tx && px < tx + tw && py >= y + Math.floor(h * 0.8) && py < y + h);
      }
    }
  }

  // ───────── CC0 image layers, recoloured ─────────
  private layerCache = new Map<string, HTMLCanvasElement | null>();

  private layerImage(l: Layer): HTMLCanvasElement | null {
    const key = JSON.stringify([l.src, l.tint, l.steps, l.crop, l.patch]);
    if (this.layerCache.has(key)) return this.layerCache.get(key)!;
    this.layerCache.set(key, null); // loading
    const img = new Image();
    img.onload = () => {
      const [sx, sy, sw, sh] = l.crop ?? [0, 0, img.width, img.height];
      const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
      const cx = cv.getContext('2d')!;
      cx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      if (l.patch) { const [px, py, pw, ph] = l.patch; cx.drawImage(cv, px - pw, py, pw, ph, px, py, pw, ph); }
      const data = cx.getImageData(0, 0, sw, sh), d = data.data;
      if (!l.tint) { this.layerCache.set(key, cv); return; }   // shown exactly as drawn
      const stops = l.tint.map(hex), steps = l.steps ?? 6;
      let lo = 1, hi = 0; // stretch contrast first: the source tones can sit very close together
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { const v = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const span = Math.max(hi - lo, 0.001);
      for (let i = 0; i < d.length; i += 4) {
        const lum = Math.min(1, Math.max(0, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255 - lo) / span));
        const q = Math.round(lum * (steps - 1)) / (steps - 1);       // few steps = chunky, consistent palette
        const seg = q < 0.5 ? 0 : 1, t = seg === 0 ? q * 2 : (q - 0.5) * 2;
        for (let k = 0; k < 3; k++) d[i + k] = Math.round(stops[seg][k] + (stops[seg + 1][k] - stops[seg][k]) * t);
      }
      cx.putImageData(data, 0, 0);
      this.layerCache.set(key, cv);
    };
    img.src = `${import.meta.env.BASE_URL}art/${l.src.includes('/') ? l.src : `cc0/${l.src}`}`;
    return null;
  }

  private camX = 0; private camY = 0;
  private animStart = new Map<Layer, number>();

  /** A one-shot flipbook (e.g. something crossing the road). Frames preload even while it is idle. */
  private drawAnim(l: Layer, t: number): void {
    const cvs = l.frames!.map((f) => this.layerImage({ src: f }));
    if (!this.check(l.when)) { this.animStart.delete(l); return; }
    if (!this.animStart.has(l)) this.animStart.set(l, t);
    const i = Math.floor(((t - this.animStart.get(l)!) * 1000) / (l.ms ?? 80));
    const cv = cvs[Math.min(i, l.hold ? cvs.length - 1 : cvs.length)];
    if (cv) { this.ctx.imageSmoothingEnabled = false; this.ctx.drawImage(cv, 0, 0, cv.width, cv.height); }
  }

  private drawLayer(l: Layer, t: number): void {
    const cv = this.layerImage(l); if (!cv) return;
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    c.globalAlpha = l.alpha ?? 1;
    const y = Math.round(l.y ?? 0);
    if (l.tile) {
      const off = l.drift ? Math.floor((t * l.drift) % cv.width) : 0;
      for (let x = Math.round(l.x ?? 0) - off - cv.width; x < W; x += cv.width) c.drawImage(cv, x, y, cv.width, l.dh ?? cv.height);
    } else c.drawImage(cv, Math.round(l.x ?? 0), y, cv.width, l.dh ?? cv.height);
    c.globalAlpha = 1;
  }

  /** Light as stepped rings: gives a pixel-art falloff instead of a smooth gradient. */
  private pool(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, style: (a: number) => string, i: number): void {
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      ctx.fillStyle = style(i / steps);
      ctx.beginPath(); ctx.arc(cx, cy, r * (1 - k / steps), 0, Math.PI * 2); ctx.fill();
    }
  }

  /** Flapping, drifting bat silhouettes with red eyes, drawn after the lighting so they stay crisp. */
  private drawBats(bats: [number, number, number, number][], t: number): void {
    const c = this.ctx, ms = REDUCED_MOTION ? 0 : t * 1000;
    bats.forEach(([x, y, size, f], i) => {
      const down = (Math.floor(ms / (size > 1 ? 220 : 140)) + f) % 2, sprite = down ? BAT_DOWN : BAT_UP;
      const bx = Math.round(x + Math.sin(ms / 900 + i * 2) * 6), by = Math.round(y + Math.sin(ms / 500 + i) * 3);
      c.fillStyle = '#07040a';
      sprite.forEach((row, j) => [...row].forEach((ch, k) => { if (ch !== '.') c.fillRect(bx + k * size, by + j * size, size, size); }));
      if (size > 1) { c.fillStyle = '#ff3b30'; const ey = by + (down ? 3 : 5) * size; for (const k of [6, 8]) c.fillRect(bx + k * size, ey, 2, 2); }
    });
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
    // first-person camera: the view leans toward where you look and breathes slowly
    const pov = s.pov === true;   // off by default: the sway just read as screen shake
    this.camX += ((0.5 - this.ptr.x) * 6 - this.camX) * 0.06;
    this.camY += ((0.5 - this.ptr.y) * 3.5 - this.camY) * 0.06;
    c.save();
    if (pov) {
      c.translate(W / 2, H / 2); c.scale(1.05, 1.05);
      c.translate(-W / 2 + Math.round(this.camX), -H / 2 + Math.round(this.camY + Math.sin(t * 1.5) * 0.8));
    }
    for (const l of s.layers ?? []) {
      if (l.frames) this.drawAnim(l, t);
      else if (this.check(l.when)) this.drawLayer(l, t);
    }
    c.restore();
    if (s.road) this.drawRoad(s.road, t);
    this.drawShapes(s);
    if (s.flies) this.drawFlies(s.flies, t);

    if (s.fog) for (let i = 0; i < 3; i++) {
      const x = ((t * (3 + i * 2) + i * 110) % (W + 160)) - 80;
      c.fillStyle = `rgba(${s.fogColor ?? '150,170,190'},${0.09 * s.fog})`;
      c.beginPath(); c.ellipse(x * (W / 320), H * (0.52 + i * 0.12), 90 * (W / 320), (11 + i * 3) * (W / 320), 0, 0, Math.PI * 2); c.fill();
    }

    // lighting: lay darkness down, then cut pools of light out of it
    const lights: Light[] = s.lights.filter((l) => this.check(l.when));
    if (this.flashOn()) lights.push({ x: this.ptr.x * 100, y: this.ptr.y * 100, r: 24, color: '#fff0b8', i: 1 });
    const l = this.lctx;
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
    l.fillStyle = s.ambient; l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out';
    const wob = (ll: Light) => (ll.kind === 'fire' ? 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.random() : ll.r === 24 ? 1 + 0.015 * Math.sin(t * 40) : 1);
    for (const ll of lights) this.pool(l, (ll.x / 100) * W, (ll.y / 100) * H, (ll.r / 100) * W * wob(ll), (a) => `rgba(0,0,0,${a * 1.1})`, ll.i);
    if (!BRIGHT) c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = 'lighter';
    for (const ll of lights) this.pool(c, (ll.x / 100) * W, (ll.y / 100) * H, (ll.r / 100) * W * 0.8 * wob(ll), (a) => rgba(ll.color, a * 0.22), ll.i);
    c.globalCompositeOperation = 'source-over';
    if (s.batSprites) this.drawBats(s.batSprites, t);
  }
}
