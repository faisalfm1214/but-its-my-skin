import type { Shape } from '../engine/types';

/**
 * Marcus: a hand-composed pixel close-up for a 640x360 scene.
 * Coordinates below are in canvas pixels; the helpers convert them to the percentages shapes use.
 */
const X = (px: number): number => px / 6.4;
const Y = (py: number): number => py / 3.6;
type Style = Omit<Shape, 'k' | 'x' | 'y' | 'w' | 'h'>;
const box = (px: number, py: number, pw: number, ph: number, st: Style, k: Shape['k'] = 'rect'): Shape =>
  ({ k, x: X(px), y: Y(py), w: X(pw), h: Y(ph), ...st });
const seg = (x0: number, y0: number, x1: number, y1: number, c: string, thick = 1): Shape[] =>
  Array.from({ length: thick }, (_, i) => ({ k: 'line' as const, x: X(x0), y: Y(y0 + i), w: X(x1 - x0), h: Y(y1 - y0), c }));

// tiny seeded random so the art is identical on every load
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const SKIN = { hi: '#e6d6c4', mid: '#bda696', sh: '#7d6a5e', dk: '#4e4038', ol: '#150f0c' };
const BLOOD = { wet: '#c43a3a', fresh: '#8a1414', mid: '#5a0c0c', old: '#3a0707', dried: '#240404' };

/** A limb as thin slices: tilts and tapers, lit from above (highlight top, shadow underneath), with outline. */
const limb = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): Shape[] => {
  const out: Shape[] = [], n = Math.ceil(Math.abs(x1 - x0) / 4), r = rng(11);
  for (let i = 0; i < n; i++) {
    const t = i / n, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t, top = cy - w / 2;
    out.push(box(cx, top, 5, w, { c: SKIN.mid }));
    out.push(box(cx, top, 5, w * 0.17, { c: SKIN.hi }));
    out.push(box(cx, top + w * 0.66, 5, w * 0.34, { c: SKIN.sh }));
    out.push(box(cx, top + w * 0.84, 5, w * 0.16, { c: SKIN.dk }));
    if (r() < 0.5) out.push(box(cx + 1, top + w * 0.62, 3, 2, { c: SKIN.mid }));       // dithered shadow edge
    out.push(box(cx, top - 1.5, 5, 1.5, { c: SKIN.ol }), box(cx, top + w, 5, 1.5, { c: SKIN.ol }));
  }
  return out;
};

/** A curled finger: three segments with knuckle highlights and a dark, bloodied nail. */
const finger = (x: number, y: number, len: number, w: number, bend: number): Shape[] => {
  const out: Shape[] = [];
  let cx = x, cy = y, ww = w;
  for (let i = 0; i < 3; i++) {
    const l = len / 3 + 3;
    out.push(box(cx, cy, l, ww, { c: SKIN.mid, hi: SKIN.hi, sh: SKIN.sh, ol: SKIN.ol }, 'ell'));
    out.push(box(cx + l * 0.55, cy + 2, 3, 2, { c: SKIN.hi }));                                          // knuckle shine
    cx += l - 4; cy += bend * (i + 1); ww *= 0.9;
  }
  out.push(box(cx - 3, cy + 1, 9, ww - 3, { c: '#3a0a0a', hi: '#8a3030', ol: SKIN.ol }, 'ell'));        // nail, caked with blood
  return out;
};

const flannel = (px: number, py: number, pw: number, ph: number, tearRight = true): Shape[] => {
  const out: Shape[] = [box(px, py, pw, ph, { c: '#5a1414', hi: '#8a2c2c', sh: '#3a0c0c', ol: '#120404', tex: 0.07 })];
  for (let i = 10; i < pw - 4; i += 26) out.push(box(px + i, py, 5, ph, { c: '#1e0a0a' }));
  for (let j = 12; j < ph - 4; j += 30) out.push(box(px, py + j, pw, 5, { c: '#1e0a0a' }));
  if (tearRight) for (let j = 4; j < ph - 6; j += 20) out.push(box(px + pw - 3, py + j, 9 + ((j * 7) % 8), 10, { c: '#5a1414', ol: '#120404', sh: '#3a0c0c' }, 'tri'));
  return out;
};

export const bodyShapes = (): Shape[] => {
  const out: Shape[] = [];
  const r = rng(5);

  // ── the floor: gravel and old stains, so it reads as cave stone rather than a flat colour
  for (let i = 0; i < 160; i++) {
    const x = r() * 640, y = 150 + r() * 210, s = 3 + r() * 9;
    out.push(box(x, y, s, s * 0.6, { c: r() < 0.5 ? '#1d1b1f' : '#2a272c', hi: '#3a363e', ol: '#0a090b' }, 'ell'));
  }

  // ── blood: layered pools with a wet shine and dark clots
  out.push(box(10, 236, 620, 130, { c: BLOOD.dried, sh: '#160202', tex: 0.06 }, 'ell'));
  out.push(box(50, 256, 540, 96, { c: BLOOD.old, hi: BLOOD.mid, sh: BLOOD.dried }, 'ell'));
  out.push(box(120, 272, 400, 66, { c: BLOOD.mid, hi: BLOOD.fresh, sh: BLOOD.old, tex: 0.04 }, 'ell'));
  for (const [x, y, w] of [[210, 282, 16], [330, 292, 26], [430, 284, 12], [150, 300, 10], [480, 304, 18]]) out.push(box(x, y, w, 2, { c: BLOOD.wet }));
  for (const [x, y, w, h] of [[250, 300, 34, 14], [380, 310, 24, 10], [170, 286, 18, 10]]) out.push(box(x, y, w, h, { c: '#1a0202', hi: '#3a0808' }, 'ell'));

  // ── the torso: flannel soaked dark, torn open
  out.push(...flannel(0, 40, 190, 230));
  out.push(box(10, 110, 170, 150, { c: '#2c0808', sh: '#1a0404', tex: 0.1 }, 'ell'));                    // blood-soaked cloth
  out.push(box(34, 120, 124, 100, { c: '#1a0303', ol: '#5a0a0a', tex: 0.06 }, 'ell'));                   // the wound, ragged and deep
  out.push(box(62, 140, 70, 54, { c: '#4a0808', hi: '#a02222', sh: '#2a0404' }, 'ell'));                  // raw flesh, glistening
  out.push(box(86, 154, 30, 22, { c: '#7a1414', hi: '#d04848' }, 'ell'));
  for (let i = 0; i < 4; i++) { // ribs showing through, curved like the real thing
    const y = 134 + i * 18;
    out.push(...seg(44 + i * 3, y, 78 + i * 2, y + 6, '#d8d0c0', 2), ...seg(78 + i * 2, y + 6, 116, y + 3, '#d8d0c0', 2), ...seg(44 + i * 3, y + 2, 78 + i * 2, y + 8, '#7a7262', 1));
  }
  for (let i = 0; i < 18; i++) out.push(box(30 + r() * 140, 118 + r() * 110, 1 + r() * 3, 1 + r() * 3, { c: r() < 0.5 ? '#6a1010' : '#1a0303' }, 'ell')); // gore flecks

  // ── the arm flung toward you, tilting very slightly and tapering to the wrist
  out.push(...flannel(170, 128, 100, 86));                                                               // torn sleeve over the upper arm
  out.push(...limb(262, 176, 520, 188, 58, 46));
  // exposed bone near the elbow: a white splinter punching through
  out.push(box(300, 140, 22, 40, { c: '#e8e0d0', hi: '#ffffff', sh: '#9a927f', ol: '#2a2418' }, 'tri'));
  out.push(box(296, 168, 34, 18, { c: '#5a0a0a', hi: '#a82020', ol: '#1a0404' }, 'ell'));
  // three claw gouges, flesh parted: dark core, pale torn edges
  for (const [gx, gy] of [[340, 150], [366, 146], [392, 148]]) {
    out.push(...seg(gx - 2, gy, gx + 40, gy + 64, '#d09890', 1), ...seg(gx, gy, gx + 42, gy + 64, '#3a0404', 4), ...seg(gx + 4, gy, gx + 46, gy + 64, '#d09890', 1));
    out.push(box(gx + 40, gy + 62, 4, 18, { c: BLOOD.fresh, hi: BLOOD.wet }));                           // drip
  }
  // spatter across the skin
  for (let i = 0; i < 40; i++) out.push(box(280 + r() * 220, 150 + r() * 60, 1 + r() * 4, 1 + r() * 3, { c: r() < 0.5 ? BLOOD.fresh : BLOOD.mid }, 'ell'));

  // ── the watch: strap, big face, cracked glass, hands at 3:12, blood across it
  out.push(box(418, 146, 112, 80, { c: '#2a2420', hi: '#4e443c', sh: '#16120f', ol: '#0a0806' }));
  out.push(box(432, 138, 82, 92, { c: '#c7d0d8', hi: '#ffffff', sh: '#8a96a2', ol: '#101418' }, 'ell'));
  out.push(box(444, 150, 58, 68, { c: '#eef3f8', ol: '#6a7682', sh: '#cfd8e0' }, 'ell'));
  for (let i = 0; i < 12; i++) { // hour ticks
    const a = (i / 12) * Math.PI * 2, cx = 473, cy = 184;
    out.push(box(cx + Math.sin(a) * 26 - 1, cy - Math.cos(a) * 30 - 1, 2, 3, { c: '#202830' }));
  }
  out.push(...seg(473, 184, 473, 158, '#101418', 2), ...seg(473, 184, 492, 184, '#101418', 3));          // minute hand at 12, hour hand at 3
  out.push(...seg(456, 156, 490, 208, '#434b54', 1), ...seg(462, 204, 496, 170, '#434b54', 1), ...seg(473, 184, 458, 210, '#434b54', 1)); // cracks
  out.push(box(486, 192, 8, 12, { c: BLOOD.fresh, hi: BLOOD.wet }, 'ell'));

  // ── the hand: palm up, fingers curling
  out.push(box(514, 156, 96, 74, { c: SKIN.mid, hi: SKIN.hi, sh: SKIN.sh, ol: SKIN.ol }, 'ell'));
  out.push(box(520, 196, 70, 36, { c: SKIN.sh }, 'ell'));
  out.push(...seg(540, 190, 596, 200, SKIN.dk, 1), ...seg(546, 176, 600, 182, SKIN.dk, 1));               // palm creases
  out.push(...finger(584, 158, 54, 12, 2), ...finger(588, 176, 58, 12, 1.4), ...finger(588, 194, 56, 12, 0.8), ...finger(580, 211, 44, 11, 0.2));
  out.push(...finger(526, 138, 50, 15, -2.2));                                                           // thumb
  out.push(box(560, 190, 30, 20, { c: BLOOD.mid, hi: BLOOD.fresh }, 'ell'));                             // blood pooled in the palm

  // ── drips from the arm into the pool
  for (const [x, y, h] of [[372, 218, 38], [446, 222, 30], [512, 226, 22]]) out.push(box(x, y, 3, h, { c: BLOOD.fresh, hi: BLOOD.wet }), box(x - 2, y + h, 7, 5, { c: BLOOD.wet }, 'ell'));

  return out;
};
