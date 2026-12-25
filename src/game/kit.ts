import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

/** Building blocks for the 3D worlds: procedural textures and low-poly props. No model files needed. */

export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

type G2 = CanvasRenderingContext2D;
export function tex(w: number, h: number, draw: (g: G2, w: number, h: number) => void, rep: [number, number] = [1, 1]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const noiseTex = (base: [number, number, number], vary: number, rep: [number, number] = [1, 1], size = 64, seed = 3): THREE.CanvasTexture =>
  tex(size, size, (g, w, h) => {
    const r = rng(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (r() - 0.5) * vary;
      g.fillStyle = `rgb(${Math.max(0, base[0] + v)},${Math.max(0, base[1] + v)},${Math.max(0, base[2] + v)})`; g.fillRect(x, y, 1, 1);
    }
  }, rep);
export const barkTex = (): THREE.CanvasTexture => tex(32, 64, (g, w, h) => {
  const r = rng(5); g.fillStyle = '#2a1f17'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x++) { g.fillStyle = `rgba(${r() < 0.5 ? '10,6,4' : '70,54,40'},${0.4 + r() * 0.5})`; g.fillRect(x, 0, 1 + Math.floor(r() * 2), h); }
}, [1, 2]);
export const rockTex = (rep: [number, number] = [4, 4]): THREE.Texture => photoTex('Rock064', rep);

export const lam = (color: number | THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial =>
  new THREE.MeshLambertMaterial(typeof color === 'number' ? { color, ...extra } : { map: color, ...extra });
export const glow = (color: number, extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color, fog: false, ...extra });

export function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); return mesh;
}

export function ground(size: number, base: [number, number, number], y = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(photoTex('Ground037', [size / 5, size / 5]), { color: new THREE.Color(base[0] / 70, base[1] / 70, base[2] / 70).multiplyScalar(0.95) }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
}

/** A ring of pines as two instanced meshes. `avoid` carves out clearings and paths. */
export function forest(n: number, extent: number, avoid: (x: number, z: number) => boolean, seed = 11, tint = 0x86a68c): THREE.Group {
  const r = rng(seed), g = new THREE.Group();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6), lam(photoTex('Bark001', [1, 2])), n);
  const lay1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.6, 6), lam(blotchTex([60, 100, 66], [[30, 60, 40], [90, 130, 80], [50, 70, 30]], [1, 1], 64, 9, 40), { color: tint }), n);
  const lay2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 2.2, 6), lam(blotchTex([60, 100, 66], [[30, 60, 40], [90, 130, 80], [50, 70, 30]], [1, 1], 64, 9, 40), { color: tint }), n);
  const dm = new THREE.Object3D();
  let i = 0;
  for (let tries = 0; i < n && tries < n * 20; tries++) {
    const x = (r() - 0.5) * extent, z = (r() - 0.5) * extent;
    if (avoid(x, z)) continue;
    const h = 4 + r() * 5, s = 0.8 + r() * 0.7;
    dm.rotation.set(0, r() * 6, 0);
    dm.position.set(x, h / 2, z); dm.scale.set(1, h, 1); dm.updateMatrix(); trunk.setMatrixAt(i, dm.matrix);
    dm.position.set(x, h * 0.62, z); dm.scale.set(s, s * h / 6, s); dm.updateMatrix(); lay1.setMatrixAt(i, dm.matrix);
    dm.position.set(x, h * 0.9, z); dm.scale.set(s * 0.9, s * h / 6, s * 0.9); dm.updateMatrix(); lay2.setMatrixAt(i, dm.matrix);
    i++;
  }
  for (const m of [trunk, lay1, lay2]) { m.count = i; m.instanceMatrix.needsUpdate = true; g.add(m); }
  return g;
}

export function stars(n = 260, radius = 90): THREE.Points {
  const r = rng(21), pos: number[] = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, e = 0.15 + r() * 1.3; pos.push(Math.cos(a) * Math.cos(e) * radius, Math.sin(e) * radius, Math.sin(a) * Math.cos(e) * radius); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdde6ff, size: 1.6, sizeAttenuation: false, fog: false }));
}

export function moon(x: number, y: number, z: number, light = 0.7): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), glow(0xf0f4ff)); m.position.set(x, y, z); g.add(m); g.add(glowSprite('rgba(170,200,255,1)', 46, x, y, z - 1, 0.8));
  const l = new THREE.DirectionalLight(0x7f96d8, light); l.position.set(x, y, z); g.add(l);
  return g;
}

const texLoader = new THREE.TextureLoader();
/** A real CC0 photo texture (ambientCG), softened and tiled. */
export function photoTex(name: string, rep: [number, number]): THREE.Texture {
  const t = texLoader.load(`${import.meta.env.BASE_URL}tex/${name}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

// ───────── painted textures: soft blotches, not static ─────────
export const blotchTex = (base: [number, number, number], accents: [number, number, number][], rep: [number, number] = [1, 1], size = 128, seed = 3, n = 90): THREE.CanvasTexture =>
  tex(size, size, (g, w, h) => {
    const r = rng(seed), c = (a: number[], al = 1): string => `rgba(${a[0]},${a[1]},${a[2]},${al})`;
    g.fillStyle = c(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const a = accents[Math.floor(r() * accents.length)], x = r() * w, y = r() * h, rr = 4 + r() * (w / 6);
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {   // wraps, so it tiles
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rr); gr.addColorStop(0, c(a, 0.5)); gr.addColorStop(1, c(a, 0));
        g.fillStyle = gr; g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2);
      }
    }
  }, rep);

export function glowSprite(color: string, size: number, x: number, y: number, z: number, opacity = 1): THREE.Sprite {
  const t = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, color); gr.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity, blending: THREE.AdditiveBlending }));
  sp.scale.set(size, size, 1); sp.position.set(x, y, z); return sp;
}

// ───────── people ─────────
export interface Look { skin: number; hair: number; jacket: number; shirt: number; pants: number; beard?: boolean; hat?: number; ponytail?: boolean }
export const MARCUS: Look = { skin: 0x7a4a2e, hair: 0x1a120d, jacket: 0x4a5a38, shirt: 0x8a2a2a, pants: 0x2f3a52, beard: true };
export const DANI: Look = { skin: 0xd4a07c, hair: 0x6a3a22, jacket: 0xa8682a, shirt: 0xdcd6c6, pants: 0x1e222a, hat: 0x2f6068, ponytail: true };

const hex = (n: number): string => '#' + n.toString(16).padStart(6, '0');
const shade = (n: number, k: number): string => { const r = Math.min(255, ((n >> 16) & 255) * k), gg = Math.min(255, ((n >> 8) & 255) * k), b = Math.min(255, (n & 255) * k); return `rgb(${r | 0},${gg | 0},${b | 0})`; };

/** A painted face, the way the old games did it: shaded skin, sunk eyes, tired shadows, a real mouth. */
const face = (look: Look, scared: boolean, gore = false): THREE.CanvasTexture => {
  const t = tex(128, 128, (g, w, h) => {
    const sk = look.skin;
    g.clearRect(0, 0, w, h); g.save(); g.beginPath(); g.ellipse(w * 0.5, h * 0.52, w * 0.47, h * 0.5, 0, 0, 6.3); g.clip();
    const base = g.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.62);
    base.addColorStop(0, shade(sk, 1.12)); base.addColorStop(1, shade(sk, 0.62));
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(look.skin);
    for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,20,14' : '255,220,190'},${0.03 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
    // brow ridge and eye sockets
    for (const ex of [0.3, 0.7]) {
      g.fillStyle = 'rgba(40,18,14,0.4)'; g.beginPath(); g.ellipse(w * ex, h * 0.46, 15, 11, 0, 0, 6.3); g.fill();
      g.fillStyle = '#ddd6c4'; g.beginPath(); g.ellipse(w * ex, h * 0.46, scared ? 11 : 9.5, scared ? 11 : 6, 0, 0, 6.3); g.fill();
      g.fillStyle = '#4a3a2a'; g.beginPath(); g.arc(w * ex, h * 0.46, scared ? 5 : 4.6, 0, 6.3); g.fill();
      g.fillStyle = '#080605'; g.beginPath(); g.arc(w * ex, h * 0.46, scared ? 2.2 : 2.6, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(w * ex - 3, h * 0.46 - 4, 2, 2);
      g.strokeStyle = shade(look.hair, 1.0); g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(w * (ex - 0.13), h * (scared ? 0.3 : 0.37)); g.lineTo(w * (ex + 0.13 * (ex < 0.5 ? 1 : 1)), h * (scared ? 0.27 : 0.34)); g.stroke();
      g.fillStyle = 'rgba(60,30,40,0.35)'; g.beginPath(); g.ellipse(w * ex, h * 0.55, 13, 4, 0, 0, 6.3); g.fill();   // tired bags
    }
    g.strokeStyle = 'rgba(50,24,18,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.5, h * 0.46); g.lineTo(w * 0.47, h * 0.64); g.lineTo(w * 0.53, h * 0.65); g.stroke();   // nose
    if (look.beard) {
      g.fillStyle = shade(look.hair, 1.0); g.beginPath(); g.moveTo(w * 0.04, h * 0.6); g.quadraticCurveTo(w * 0.5, h * 0.62, w * 0.96, h * 0.6); g.lineTo(w * 0.9, h); g.lineTo(w * 0.1, h); g.fill();
      g.fillStyle = '#3a1816'; g.beginPath(); g.ellipse(w * 0.5, h * 0.79, 11, scared ? 7 : 2.8, 0, 0, 6.3); g.fill();
    } else {
      g.fillStyle = scared ? '#240606' : '#8a4a44'; g.beginPath(); g.ellipse(w * 0.5, h * 0.78, scared ? 10 : 12, scared ? 14 : 3, 0, 0, 6.3); g.fill();
      if (scared) { g.fillStyle = '#d8d0c0'; g.fillRect(w * 0.44, h * 0.66, w * 0.12, 4); }
      else { g.fillStyle = 'rgba(120,60,56,0.7)'; g.beginPath(); g.ellipse(w * 0.5, h * 0.74, 10, 3, 0, 0, 6.3); g.fill(); }
    }
    if (gore) {
      g.fillStyle = '#050202'; g.beginPath(); g.ellipse(w * 0.7, h * 0.46, 11, 10, 0, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(120,8,8,0.9)'; g.lineWidth = 2.4;
      for (const [x, y, l] of [[0.7, 0.52, 0.4], [0.66, 0.5, 0.3], [0.32, 0.52, 0.3], [0.5, 0.8, 0.2], [0.42, 0.78, 0.22], [0.58, 0.8, 0.18]]) { g.beginPath(); g.moveTo(w * x, h * y); g.quadraticCurveTo(w * (x + 0.03), h * (y + l / 2), w * x, h * (y + l)); g.stroke(); }
      g.fillStyle = 'rgba(100,6,6,0.55)'; g.beginPath(); g.ellipse(w * 0.5, h * 0.82, 18, 13, 0, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(190,190,200,0.35)'; g.beginPath(); g.ellipse(w * 0.3, h * 0.46, 9, 8, 0, 0, 6.3); g.fill();   // clouded eye
    }
    g.restore();
  });
  t.magFilter = t.minFilter = THREE.LinearFilter; return t;
};

/** Cloth, painted: folds, a pattern, a little dirt. */
const cloth = (color: number, kind: 'plaid' | 'quilt' | 'denim' | 'plain', accent = 0x000000): THREE.CanvasTexture => {
  const t = tex(64, 64, (g, w, h) => {
    g.fillStyle = hex(color); g.fillRect(0, 0, w, h);
    const r = rng(color);
    if (kind === 'plaid') { g.fillStyle = shade(accent, 1); g.globalAlpha = 0.55; for (let i = 0; i < w; i += 16) { g.fillRect(i, 0, 5, h); g.fillRect(0, i, w, 5); } g.globalAlpha = 1; }
    if (kind === 'quilt') { g.strokeStyle = shade(color, 0.8); g.lineWidth = 1.5; for (let y = 0; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
    if (kind === 'denim') { g.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 80; i++) g.fillRect(r() * w, r() * h, 1, 5); }
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
  });
  t.magFilter = t.minFilter = THREE.LinearFilter; return t;
};
const hairTex = (color: number): THREE.CanvasTexture => tex(32, 32, (g, w, h) => { g.fillStyle = shade(color, 0.9); g.fillRect(0, 0, w, h); const r = rng(color); for (let i = 0; i < 40; i++) { g.strokeStyle = shade(color, 0.6 + r() * 0.9); g.lineWidth = 1; g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); } });

export interface Person extends THREE.Group { armL: THREE.Group; armR: THREE.Group; head: THREE.Group }
const tube = (r0: number, r1: number, len: number, m: THREE.Material, x: number, y: number, z: number, seg = 6): THREE.Mesh => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg, 1), m); k.position.set(x, y, z); return k; };
const lump = (r: number, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): THREE.Mesh => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); return k; };

/** Faceted, hand-painted, slightly wrong: the proportions of an old low-poly person. */
export function person(look: Look, opts: { sit?: boolean; scared?: boolean; gore?: boolean } = {}): Person {
  const g = new THREE.Group() as Person;
  const skin = lam(look.skin), jacketM = lam(cloth(look.jacket, look.beard ? 'plain' : 'quilt')), shirtM = lam(cloth(look.shirt, look.beard ? 'plaid' : 'plain', look.beard ? 0x2a0a0a : 0)), pantsM = lam(cloth(look.pants, 'denim'));
  if (opts.sit) {
    for (const x of [-0.12, 0.12]) { const th = tube(0.1, 0.085, 0.5, pantsM, x, 0.5, 0.25); th.rotation.x = Math.PI / 2; g.add(th, tube(0.085, 0.07, 0.5, pantsM, x, 0.25, 0.5)); }
  } else {
    for (const x of [-0.11, 0.11]) g.add(tube(0.1, 0.075, 0.82, pantsM, x, 0.41, 0));
  }
  const ty = (opts.sit ? 0.5 : 0.82);
  const torso = tube(0.2, 0.25, 0.62, jacketM, 0, ty + 0.31, 0); torso.scale.z = 0.62; g.add(torso);   // narrow at the waist, wide at the shoulders
  g.add(tube(0.13, 0.09, 0.1, shirtM, 0, ty + 0.66, 0.02), lump(0.07, shirtM, 0, ty + 0.5, 0.13, 1, 2.2, 0.35));
  const mkArm = (x: number): THREE.Group => {
    const a = new THREE.Group(); a.position.set(x, ty + 0.58, 0);
    a.add(lump(0.085, jacketM, 0, 0, 0), tube(0.07, 0.055, 0.5, jacketM, 0, -0.27, 0), lump(0.065, skin, 0, -0.58, 0, 1, 1.25, 0.7));
    return a;
  };
  const shoeM = lam(0x16110e);
  if (!opts.sit) for (const x of [-0.11, 0.11]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.26), shoeM).translateX(x).translateY(0.035).translateZ(0.05));
  g.add(tube(0.2, 0.2, 0.05, lam(0x2a1c10), 0, ty + 0.02, 0));   // belt
  g.armL = mkArm(-0.31); g.armR = mkArm(0.31); g.add(g.armL, g.armR);
  const head = new THREE.Group() as THREE.Group; g.head = head; head.position.set(0, ty + 0.84, 0);
  head.add(tube(0.045, 0.05, 0.1, skin, 0, -0.14, 0), lump(0.14, skin, 0, 0, 0, 0.95, 1.18, 1.05));
  const hairM = lam(hairTex(look.hair));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 9, 6, 0, Math.PI * 2, 0, look.hat ? 1.3 : 1.65), hairM); cap.scale.set(0.98, 1.18, 1.1); cap.position.set(0, 0.015, -0.02); cap.rotation.x = -0.3; head.add(cap);
  const fm = new THREE.MeshBasicMaterial({ map: face(look, Boolean(opts.scared), Boolean(opts.gore)), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.26, 14, 1, true, -0.85, 1.7), fm); fp.position.set(0, 0.0, 0.0); head.add(fp);
  if (look.hat) { const hm = lam(look.hat); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.16, 0.1, 8), hm); crown.position.set(0, 0.17, 0); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 8), hm); brim.position.set(0, 0.125, 0.03); head.add(crown, brim); }
  if (look.ponytail) { const pt = tube(0.05, 0.03, 0.3, hairM, 0, -0.1, -0.18); pt.rotation.x = 0.4; head.add(pt); }
  g.add(head);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

// ───────── fire ─────────
export function campfire(): { group: THREE.Group; light: THREE.PointLight; update: (t: number) => void } {
  const g = new THREE.Group();
  const log = lam(barkTex());
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1, 5), log); l.rotation.set(Math.PI / 2 - 0.3, 0, i * 1.57); l.position.y = 0.12; g.add(l); }
  const flameTex = tex(16, 24, (c, w, h) => { for (let y = 0; y < h; y++) { const half = (1 - y / h) * 6; c.fillStyle = y > h * 0.55 ? '#ffd24a' : '#ff7a1a'; c.fillRect(w / 2 - half * (y > h * 0.5 ? 0.6 : 1), y, half * 2 * (y > h * 0.5 ? 0.6 : 1), 1); } });
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    f.position.y = 0.55; f.rotation.y = (i * Math.PI) / 3; g.add(f); flames.push(f);
  }
  const light = new THREE.PointLight(0xff8a30, 2.6, 20, 1); light.position.y = 0.7; g.add(light);
  return { group: g, light, update: (t) => {
    light.intensity = 5 * (2.4 + Math.sin(t * 17) * 0.35 + Math.sin(t * 7.3) * 0.3);
    flames.forEach((f, i) => { f.scale.y = 0.9 + Math.sin(t * 11 + i * 2) * 0.15; f.scale.x = 0.9 + Math.sin(t * 9 + i) * 0.1; });
  } };
}

export function tent(color = 0x6a6a4a): THREE.Group {
  const g = new THREE.Group();
  const fab = lam(noiseTex([(color >> 16) & 255, (color >> 8) & 255, color & 255], 22, [2, 2], 16, 8), { side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.6, 4, 1, true), fab); body.rotation.y = Math.PI / 4; body.position.y = 0.8; body.castShadow = true;
  g.add(body);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({ color: 0x020202 })); door.position.set(0, 0.55, 1.18); door.rotation.x = -0.28; g.add(door);
  return g;
}

// ───────── the creature: an antlered black shape ─────────
const cap = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 7), m); k.position.set(x, y, z); return k; };
const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): THREE.Mesh => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); return k; };
const tine = (len: number, r: number, m: THREE.Material, x: number, y: number, rz: number): THREE.Mesh => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r, len, 6), m); k.position.set(x, y, 0); k.rotation.z = rz; return k; };
export function antlers(s = 1): THREE.Group {
  const g = new THREE.Group(), m = lam(0x0a0808);
  for (const side of [-1, 1]) {
    g.add(tine(0.8 * s, 0.03 * s, m, side * 0.2 * s, 0.36 * s, -side * 0.45));
    for (let i = 0; i < 3; i++) g.add(tine(0.36 * s, 0.022 * s, m, side * (0.3 + i * 0.11) * s, (0.52 + i * 0.2) * s, side * (0.5 - i * 0.22)));
  }
  return g;
}
export function creature(): { group: THREE.Group; animate: (t: number) => void } {
  const g = new THREE.Group(), m = lam(0x050404), eye = glow(0xff2a1a);
  const bd = cap(0.25, 0.8, m, 0, 0.7, 0); bd.rotation.x = Math.PI / 2; g.add(bd);
  const head = ball(0.17, m, 0, 0.95, 0.85, 1, 1, 1.3); g.add(head);
  head.add(ball(0.025, eye, -0.07, 0.04, 0.15), ball(0.025, eye, 0.07, 0.04, 0.15));
  const a = antlers(1.3); a.position.set(0, 1.05, 0.75); a.rotation.x = 0.3; g.add(a);
  const limbs: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) { const l = cap(0.05, 0.7, m, x, 0.4, z); l.geometry.translate(0, -0.3, 0); l.position.y = 0.7; g.add(l); limbs.push(l); }
  return { group: g, animate: (t) => limbs.forEach((l, i) => { l.rotation.x = Math.sin(t * 14 + i * 1.6) * 0.8; }) };
}

// ───────── hands, decals ─────────
export function hands(opts: { bloody?: boolean; claws?: boolean } = {}): THREE.Group {
  const g = new THREE.Group(), skin = lam(opts.bloody ? 0x8a5a50 : 0xc89a7c), blood = lam(0x4a0a0a), claw = lam(0x14100e);
  for (const x of [-1, 1]) {
    const h = new THREE.Group(); h.position.x = x * 0.2;
    h.add(box(0.1, 0.03, 0.11, skin, 0, 0, 0));
    for (let i = 0; i < 4; i++) {
      h.add(box(0.018, 0.018, 0.08, opts.bloody && i % 2 ? blood : skin, -0.04 + i * 0.027, 0, -0.095));
      if (opts.claws) h.add(box(0.008, 0.008, 0.09, claw, -0.04 + i * 0.027, 0, -0.18));
    }
    h.add(box(0.02, 0.02, 0.07, skin, x * -0.06, 0, -0.03));
    if (opts.bloody) h.add(box(0.1, 0.005, 0.06, blood, 0, 0.018, 0.0));
    g.add(h);
  }
  return g;
}

export function decal(w: number, h: number, draw: (g: G2, w: number, h: number) => void, x: number, y: number, z: number, rotY = 0): THREE.Mesh {
  const t = tex(32, 32, draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: true }));
  m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, y, z); return m;
}
export const bloodSplat = (g: G2, w: number, h: number): void => {
  const r = rng(4); g.fillStyle = '#5a0b0b';
  for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * w * 0.5, h / 2 + (r() - 0.5) * h * 0.5, 3 + r() * 9, 2 + r() * 7, r() * 3, 0, 6.3); g.fill(); }
  g.fillStyle = '#8a1414'; g.beginPath(); g.ellipse(w / 2, h / 2, 6, 5, 0, 0, 6.3); g.fill();
};
export const clawPrint = (g: G2, w: number, h: number): void => {
  g.fillStyle = '#0b0807'; g.beginPath(); g.ellipse(w / 2, h * 0.65, 8, 6, 0, 0, 6.3); g.fill();
  g.strokeStyle = '#0b0807'; g.lineWidth = 2;
  for (const dx of [-8, 0, 8]) { g.beginPath(); g.moveTo(w / 2 + dx * 0.6, h * 0.55); g.lineTo(w / 2 + dx * 1.2, h * 0.08); g.stroke(); }
};

export function eyesPair(x: number, y: number, z: number, color = 0xffd24a): THREE.Group {
  const g = new THREE.Group(); g.position.set(x, y, z);
  for (const x of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glow(color)); e.position.x = x; e.scale.set(1.4, 0.7, 0.4); g.add(e); }
  return g;
}

export function disposeTree(o: THREE.Object3D): void {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) { (mt as THREE.MeshBasicMaterial).map?.dispose(); mt.dispose(); }
  });
}

// ───────── PS1 look ─────────
export const SNAP: [number, number] = [480, 270];   // vertices wobble on a coarse grid, like the old consoles

/** Snap vertices to the pixel grid and shade flat: the jitter and wobble of PS1 geometry. */
export function ps1(m: THREE.Material): void {
  if (m.userData.ps1) return;
  m.userData.ps1 = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = { value: new THREE.Vector2(SNAP[0], SNAP[1]) };
    sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 snapped = gl_Position; snapped.xyz /= snapped.w;
      snapped.xy = floor(snapped.xy * uSnap + 0.5) / uSnap;
      snapped.xyz *= gl_Position.w; gl_Position = snapped;`);
  };
  m.customProgramCacheKey = () => 'ps1';
  m.needsUpdate = true;
}
export function ps1Tree(o: THREE.Object3D): void {
  o.traverse((c) => { const m = (c as THREE.Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach(ps1); });
}

// ───────── models (Poly Haven, CC0) ─────────
const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Object3D>>();
const base = `${import.meta.env.BASE_URL}models/`;

function loadModel(name: string): Promise<THREE.Object3D> {
  let p = cache.get(name);
  if (!p) {
    p = loader.loadAsync(`${base}${name}/${name}.gltf`).then((g) => {
      g.scene.traverse((c) => {
        const m = c as THREE.Mesh;
        if (!m.isMesh) return;
        const old = m.material as THREE.MeshStandardMaterial;
        if (old.map) { old.map.magFilter = old.map.minFilter = THREE.LinearFilter; old.map.generateMipmaps = false; }
        const nm = new THREE.MeshLambertMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : old.color });
        ps1(nm); m.material = nm;
      });
      return g.scene;
    });
    cache.set(name, p);
  }
  return p;
}


// ───────── Marcus, the painted model (original, 512px atlas, linear filtered) ─────────
let marcusLoad: Promise<THREE.Object3D> | null = null;
/** A holder that fills with the painted Marcus once the file arrives. Faces +z, feet on the ground. */
export function marcusModel(o: { sit?: boolean; drive?: boolean } = {}): THREE.Group {
  const holder = new THREE.Group();
  if (o.drive) { holder.add(glbModel('marcus/marcus_drive.glb', { gain: 1.3 })); return holder; }   // hands on the wheel, for the car
  if (o.sit) { holder.add(glbModel('marcus/marcus_sit.glb', { gain: 1.3 })); return holder; }
  marcusLoad ??= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/marcus/marcus.glb`).then((g) => {
    g.scene.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const old = m.material as THREE.MeshStandardMaterial;
      if (old.map) { old.map.magFilter = old.map.minFilter = THREE.LinearFilter; old.map.generateMipmaps = false; }
      const nm = new THREE.MeshLambertMaterial({ map: old.map ?? null });
      ps1(nm); m.material = nm;
    });
    return g.scene;
  });
  void marcusLoad.then((s) => { holder.add(s.clone(true)); });
  return holder;
}

export interface Place { x: number; y?: number; z: number; ry?: number; h?: number; w?: number; tint?: number }
/** Drop a model into the world, scaled to a target height or width and sitting on the ground. Appears once loaded. */
export function place(parent: THREE.Object3D, name: string, o: Place): void {
  void loadModel(name).then((src) => {
    const m = src.clone(true);
    const box_ = new THREE.Box3().setFromObject(m), size = box_.getSize(new THREE.Vector3());
    const k = o.h ? o.h / size.y : o.w ? o.w / Math.max(size.x, size.z) : 1;
    m.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3());
    m.position.set(o.x - c.x, (o.y ?? 0) - b2.min.y, o.z - c.z);
    const holder = new THREE.Group(); holder.add(m); holder.position.set(0, 0, 0);
    holder.rotation.y = o.ry ?? 0;
    // rotate about the model's own spot, not the world origin
    holder.position.set(o.x, 0, o.z); m.position.x -= o.x; m.position.z -= o.z;
    if (o.tint !== undefined) m.traverse((c) => { const mm = (c as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (mm?.color) mm.color = new THREE.Color(o.tint); });
    parent.add(holder);
  });
}

// ───────── Blender models (.glb): environments, characters, bodies ─────────
/** Per-frame jobs for loaded models (head turns, hand animation). The renderer clears them whenever the scene changes. */
export const syncs = new Set<(dt: number) => void>();
const glbCache = new Map<string, Promise<GLTF>>();
const loadGlb = (path: string): Promise<GLTF> => { let p = glbCache.get(path); if (!p) { p = new GLTFLoader().loadAsync(`${base}${path}`); glbCache.set(path, p); } return p; };

/** Game material from a Blender one: baked colour under the game's own lights, glowing parts unlit. */
function gameMat(old: THREE.Material, gain: number, swap?: THREE.Texture): THREE.Material {
  const s = old as THREE.MeshStandardMaterial;
  if (s.emissive && s.emissive.getHex() !== 0 && s.emissiveIntensity > 0.01) {
    const b = new THREE.MeshBasicMaterial({ color: s.emissive.clone().multiplyScalar(Math.min(s.emissiveIntensity, 1) * 0.8), fog: false }); b.userData.glow = true; return b;
  }
  const map = swap ?? s.map ?? null;
  if (map) { map.magFilter = map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; }
  const color = new THREE.Color(gain, gain, gain);
  if (!map && s.color) color.multiply(s.color);   // untextured parts keep their own colour
  return new THREE.MeshLambertMaterial({ map, color, transparent: s.transparent, alphaTest: s.alphaTest, side: s.side, opacity: s.opacity });
}
export interface GlbOpts { gain?: number; hide?: (name: string) => boolean; swap?: THREE.Texture; onLoad?: (m: THREE.Object3D, g: GLTF) => void }
/** A holder that fills with the .glb once it arrives. Blender's axes are already converted: the model sits where it was built. */
export function glbModel(path: string, o: GlbOpts = {}): THREE.Group {
  const holder = new THREE.Group();
  void loadGlb(path).then((g) => {
    const m = cloneSkinned(g.scene);
    m.traverse((c) => {
      if (o.hide?.(c.name)) c.visible = false;
      const me = c as THREE.Mesh;
      if (me.isMesh) { me.frustumCulled = false; me.material = Array.isArray(me.material) ? me.material.map((x) => gameMat(x, o.gain ?? 1, o.swap)) : gameMat(me.material, o.gain ?? 1, o.swap); }
    });
    holder.add(m); o.onLoad?.(m, g);
  });
  return holder;
}

/** A cave whose rock is a tiled photo with relief instead of the baked atlas, with the floor levelled where something has to lie on it. */
export function rockCave(path: string, flat: { x: number; z: number; r: number; y: number }, gain = 1, hide?: (name: string) => boolean): THREE.Group {
  return glbModel(path, { gain, hide, onLoad: (m) => m.traverse((c) => {
    const me = c as THREE.Mesh; if (!me.isMesh || !me.name.startsWith('cave')) return;
    const g = me.geometry = me.geometry.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), over = Math.max(0, Math.hypot(x - flat.x, z - flat.z) - flat.r);
      if (p.getY(i) < 1) p.setY(i, Math.min(p.getY(i), flat.y + over * 0.35));
      uv[i * 2] = x + p.getY(i) * 0.7; uv[i * 2 + 1] = z + p.getY(i) * 0.7;   // skewed so walls do not smear
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
    const t = photoTex('Rock064', [0.45, 0.45]), mat = me.material as THREE.MeshLambertMaterial;
    mat.map = t; mat.bumpMap = t; mat.bumpScale = 3; mat.color.multiply(new THREE.Color(0.95, 0.8, 1.25)); mat.needsUpdate = true;
  }) });
}

/** Rotate a bone about a world axis through its own joint. */
export function rotW(b: THREE.Object3D, axis: THREE.Vector3, ang: number): void {
  const pq = new THREE.Quaternion(); b.parent!.getWorldQuaternion(pq);
  const r = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  b.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq));
  b.updateMatrixWorld(true);
}
/** The painted Dani, with the same handles as the old stand-in: head turns, a sitting pose, a terrified face. */
export function daniModel(o: { sit?: boolean; scared?: boolean; limp?: boolean } = {}): Person {
  const p = new THREE.Group() as Person; p.head = new THREE.Group(); p.armL = new THREE.Group(); p.armR = new THREE.Group();
  void (async () => {
    const g = await loadGlb('dani/dani.glb');
    let swap: THREE.Texture | undefined;
    if (o.scared) { swap = await new THREE.TextureLoader().loadAsync(`${base}dani/dani_terrified.png`); swap.flipY = false; swap.colorSpace = THREE.SRGBColorSpace; }
    const m = cloneSkinned(g.scene); const bones: Record<string, THREE.Object3D> = {};
    m.traverse((c) => { if ((c as THREE.Bone).isBone) bones[c.name] = c; const me = c as THREE.Mesh; if (me.isMesh) { me.frustumCulled = false; me.material = gameMat(me.material as THREE.Material, 1.3, swap); } });
    p.add(m); m.updateMatrixWorld(true); p.userData.bones = bones;
    if (o.sit) {
      const X = new THREE.Vector3(1, 0, 0).applyQuaternion(p.getWorldQuaternion(new THREE.Quaternion()));   // her own side axis: the scene may have turned her
      // three strips the dots from bone names, so 'UpLeg.L' arrives as 'UpLegL'
      for (const s of ['L', 'R']) { rotW(bones[`UpLeg${s}`], X, -Math.PI / 2); rotW(bones[`Leg${s}`], X, Math.PI / 2); }
      bones.Hips.position.y -= 0.4; m.updateMatrixWorld(true);
    }
    if (o.limp) { const X = new THREE.Vector3(1, 0, 0); rotW(bones.Head, X, -0.7); rotW(bones.Neck, X, -0.25); for (const s of ['L', 'R']) { rotW(bones[`UpperArm${s}`], X, 0.25); rotW(bones[`ForeArm${s}`], X, 0.5); } m.updateMatrixWorld(true); }
    const head = bones.Head, rest = head.quaternion.clone(), e = new THREE.Quaternion();
    syncs.add(() => { e.setFromEuler(p.head.rotation); head.quaternion.copy(rest).multiply(e); });
  })();
  return p;
}
/** The creature: still, tall and thin. It moves by being moved. */
export function creatureModel(): { group: THREE.Group; animate: (t: number) => void } {
  const group = glbModel('creature/creature.glb', { gain: 1.4 });
  return { group, animate: (t) => { group.children[0]?.position.set(0, Math.abs(Math.sin(t * 6)) * 0.03, 0); } };
}
/** Long, dark claws on every fingertip, pointing the way the finger points, and longer fingers. */
function clawUp(m: THREE.Object3D): () => void {
  const sx = m.scale.x; m.scale.x = 1; m.updateMatrixWorld(true);
  const claw = new THREE.ConeGeometry(0.0075, 0.075, 5); claw.translate(0, 0.0375, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0x3a2a28 });
  const up = new THREE.Vector3(0, 1, 0), pw = new THREE.Vector3(), nw = new THREE.Vector3(), q = new THREE.Quaternion(), d = new THREE.Vector3();
  const tips: THREE.Object3D[] = [];
  m.traverse((n) => {
    if (!(n as THREE.Bone).isBone) return;
    const f = /^(Index|Middle|Ring|Pinky|Thumb)([123])[LR]$/.exec(n.name);
    if (f && f[2] === '3' && n.parent) tips.push(n);
  });
  for (const n of tips) {
    n.parent!.getWorldPosition(pw); n.getWorldPosition(nw); d.copy(nw).sub(pw).normalize();
    n.getWorldQuaternion(q); d.applyQuaternion(q.invert());                       // the finger's direction in the tip bone's own space
    const c = new THREE.Mesh(claw, mat); c.quaternion.setFromUnitVectors(up, d); n.add(c);
  }
  // longer fingers: stretch the first joint along its own length (Y), and everything past it comes along.
  // The idle animation writes bone scale every frame, so this is re-applied after each update.
  const stretch: [THREE.Object3D, number][] = [];
  m.traverse((n) => { const f = /^(Index|Middle|Ring|Pinky|Thumb)1[LR]$/.exec(n.name); if (f && (n as THREE.Bone).isBone) stretch.push([n, f[1] === 'Thumb' ? 1.5 : 1.9]); });
  const apply = (): void => { for (const [n, k] of stretch) n.scale.y = k; };
  m.scale.x = sx; m.updateMatrixWorld(true);
  return apply;
}
/** The player's two hands, one model mirrored, idling. */
/** The skin texture repainted bone-white, with the blood left red. */
function paleSkin(map: THREE.Texture): THREE.Texture | undefined {
  const img = map.image as CanvasImageSource & { width: number; height: number } | undefined;
  if (!img || !img.width) return undefined;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d')!; g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], gg = px[i + 1], b = px[i + 2], lum = (r + gg + b) / 3, blood = r - (gg + b) / 2;
    const k = Math.min(1, Math.max(0, (blood - 55) / 45));              // 0 = skin, 1 = blood
    const w = 150 + lum * 0.2;                                           // bone white with a little of the old shading
    px[i] = w * (1 - k) + r * 0.85 * k; px[i + 1] = (w - 4) * (1 - k) + gg * 0.7 * k; px[i + 2] = (w - 14) * (1 - k) + b * 0.7 * k;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT;
  return t;
}

export function handsModel(o: { bloody?: boolean; gap?: number; clip?: string; monster?: boolean } = {}): THREE.Group {
  const holder = new THREE.Group();
  void loadGlb(o.bloody ? 'hands/hands_bloody.glb' : 'hands/hands.glb').then((g) => {
    let pale: THREE.Texture | undefined;
    if (o.monster) g.scene.traverse((c) => { const me = c as THREE.Mesh; if (me.isMesh && !pale) { const mp = (me.material as THREE.MeshStandardMaterial).map; if (mp) pale = paleSkin(mp); } });
    for (const side of [1, -1]) {
      const m = cloneSkinned(g.scene); m.scale.x = side; m.position.x = side * (o.gap ?? 0.17);
      m.traverse((c) => { const me = c as THREE.Mesh; if (me.isMesh) { me.frustumCulled = false; me.material = gameMat(me.material as THREE.Material, o.monster ? 1.0 : 1.5, pale); if (o.monster && me.name === 'sleeve') me.visible = false; (me.material as THREE.Material).side = THREE.DoubleSide; if (o.bloody && !o.monster) (me.material as THREE.MeshLambertMaterial).color.setRGB(1.1, 0.82, 0.78); } });
      const restretch = o.monster ? clawUp(m) : undefined;
      const mx = new THREE.AnimationMixer(m); const clip = THREE.AnimationClip.findByName(g.animations, o.clip ?? 'idle'); if (clip) mx.clipAction(clip).play();
      syncs.add((dt) => { mx.update(dt); restretch?.(); }); holder.add(m);
    }
  });
  return holder;
}

// ───────── the body: Marcus, after ─────────
const fleshTex = (): THREE.CanvasTexture => { const t = tex(64, 64, (g, w, h) => {
  g.fillStyle = '#7a1a1c'; g.fillRect(0, 0, w, h); const r = rng(31);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '200,70,70' : '60,6,8'},${0.3 + r() * 0.4})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * w, 0); g.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.6, r() * w, h); g.stroke(); }
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,180,170,0.25)'; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2, 0, 0, 6.3); g.fill(); }
}, [1, 1]); t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
const gutTex = (): THREE.CanvasTexture => { const t = tex(32, 64, (g, w, h) => {
  g.fillStyle = '#b8605e'; g.fillRect(0, 0, w, h); const r = rng(77);
  for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(110,20,28,${0.25 + r() * 0.3})`; g.fillRect(0, y, w, 2 + r() * 2); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(140,20,40,0.7)'; g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); }
  g.fillStyle = 'rgba(255,220,210,0.35)'; g.fillRect(w * 0.15, 0, 3, h);
}, [4, 1]); t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
const wet = (color: number, map?: THREE.Texture): THREE.MeshPhongMaterial => new THREE.MeshPhongMaterial({ color, map, shininess: 70, specular: 0x886666 });

const bloodDecal = (w: number, h: number, seed: number, x: number, z: number, rotY = 0): THREE.Mesh => {
  const t = tex(128, 128, (g, cw, ch) => {
    const r = rng(seed);
    for (let i = 0; i < 34; i++) { const rr = 8 + r() * 30, px = cw / 2 + (r() - 0.5) * cw * 0.34, py = ch / 2 + (r() - 0.5) * ch * 0.34; const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(70,4,6,0.95)'); gr.addColorStop(0.7, 'rgba(60,4,6,0.85)'); gr.addColorStop(1, 'rgba(60,4,6,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    g.fillStyle = 'rgba(190,40,40,0.45)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cw / 2 + (r() - 0.5) * 40, ch / 2 + (r() - 0.5) * 40, 4 + r() * 8, 2 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
  });
  t.magFilter = t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, 0.012, z); m.userData.decal = true; return m;
};

/** Marcus on his back, opened up. Feet at the origin, head toward +z (the camera), chest toward the sky. */
export function corpse(look: Look = MARCUS): THREE.Group {
  const out = new THREE.Group();
  const body = person(look, { scared: true, gore: true });
  const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; inner.add(body);
  const lay = new THREE.Group(); lay.rotation.y = Math.PI; lay.add(inner); lay.position.y = 0.13; out.add(lay);
  body.head.rotation.set(0.35, 0.5, 0.25);                       // neck wrong
  body.armL.rotation.set(0, 0, -1.2);                            // flung out
  const arm = body.armR; body.remove(arm); arm.position.set(0.85, 0.07, 0.55); arm.rotation.set(0, 0, Math.PI / 2 + 0.2); arm.rotation.y = 0.6; out.add(arm);   // torn off
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 7), wet(0xaa2a2a, fleshTex())); stump.position.set(0.33, 0.22, 1.28); stump.rotation.z = Math.PI / 2; out.add(stump);
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), lam(0xe0d8c0)); bone.position.set(0.4, 0.22, 1.28); bone.rotation.z = Math.PI / 2; out.add(bone);

  const CZ = 1.05;                                                // chest, along the body
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), wet(0x5a0a0c, fleshTex())); cavity.scale.set(1, 0.4, 1.35); cavity.position.set(0, 0.2, CZ); out.add(cavity);
  const ribM = lam(0xe2d9bd);
  for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.15 - Math.abs(i - 2.5) * 0.01, 0.014, 5, 12, Math.PI), ribM); rib.position.set(0, 0.14, CZ - 0.2 + i * 0.075); rib.rotation.z = 0; rib.scale.y = 0.8; out.add(rib); }
  const gut = gutTex(), pink = wet(0xc87070, gut), dark = wet(0x6a2030, fleshTex());
  const loops: [number, number, number][][] = [
    [[0, 0.24, CZ - 0.05], [0.12, 0.3, CZ - 0.15], [0.28, 0.2, CZ - 0.3], [0.42, 0.06, CZ - 0.45], [0.55, 0.045, CZ - 0.7], [0.4, 0.045, CZ - 0.95], [0.2, 0.045, CZ - 0.85], [0.28, 0.05, CZ - 0.6]],
    [[-0.05, 0.24, CZ], [-0.18, 0.3, CZ - 0.1], [-0.3, 0.18, CZ - 0.25], [-0.45, 0.06, CZ - 0.2], [-0.6, 0.045, CZ - 0.4], [-0.5, 0.045, CZ - 0.65], [-0.35, 0.045, CZ - 0.5]],
    [[0.05, 0.24, CZ + 0.1], [0.18, 0.26, CZ + 0.22], [0.4, 0.12, CZ + 0.3], [0.62, 0.05, CZ + 0.15], [0.7, 0.045, CZ - 0.1]],
  ];
  loops.forEach((pts, i) => { const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))); const tube_ = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.038 - i * 0.004, 7, false), pink); out.add(tube_); });
  const liver = new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 7), dark); liver.scale.set(1.3, 0.55, 0.9); liver.position.set(0.5, 0.06, CZ - 0.2); out.add(liver);
  const stomach = new THREE.Mesh(new THREE.SphereGeometry(0.08, 9, 7), pink); stomach.scale.set(1, 0.6, 1.2); stomach.position.set(-0.22, 0.07, CZ - 0.55); out.add(stomach);
  for (let i = 0; i < 4; i++) { const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshLambertMaterial({ color: 0x35452a, side: THREE.DoubleSide })); flap.position.set((i % 2 ? 0.2 : -0.2), 0.2, CZ - 0.08 + (i - 1.5) * 0.1); flap.rotation.set(-0.5, 0, (i % 2 ? -0.9 : 0.9)); out.add(flap); }
  out.add(bloodDecal(3.0, 3.4, 5, 0.1, 0.8), bloodDecal(1.4, 3.4, 9, -0.3, -1.6, 0.2));
  out.scale.setScalar(1.3);   // the pool, and a drag mark into the dark
  return out;
}

// ───────── set dressing ─────────
const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture => { const t = tex(w, h, draw); t.magFilter = t.minFilter = THREE.LinearFilter; return t; };

/** A framed picture on a wall. empty = the glass and picture are gone. */
export function frame(w: number, h: number, kind: 'empty' | 'portrait' | 'landscape', x: number, y: number, z: number, ry = 0, tilt = 0): THREE.Group {
  const g = new THREE.Group(), wood = lam(0x4a3418), gold = lam(0x8a6a2a);
  for (const [bw, bh, px, py] of [[w, 0.06, 0, h / 2], [w, 0.06, 0, -h / 2], [0.06, h, -w / 2, 0], [0.06, h, w / 2, 0]] as const) g.add(box(bw, bh, 0.05, wood, px, py, 0));
  g.add(box(w - 0.1, 0.02, 0.06, gold, 0, h / 2 - 0.05, 0.01));
  if (kind !== 'empty') {
    const t = paint(64, 64, (c, cw, ch) => {
      const r = rng(w * 100 + h);
      c.fillStyle = kind === 'portrait' ? '#2a2018' : '#4a5a48'; c.fillRect(0, 0, cw, ch);
      if (kind === 'portrait') { c.fillStyle = '#8a6a50'; c.beginPath(); c.ellipse(cw / 2, ch * 0.38, 12, 15, 0, 0, 6.3); c.fill(); c.fillStyle = '#1a1410'; c.fillRect(cw * 0.3, ch * 0.7, cw * 0.4, ch * 0.3); c.fillStyle = '#050303'; c.fillRect(cw * 0.4, ch * 0.34, 4, 3); c.fillRect(cw * 0.56, ch * 0.34, 4, 3); }
      else { c.fillStyle = '#2a3a50'; c.fillRect(0, 0, cw, ch * 0.5); c.fillStyle = '#16241a'; for (let i = 0; i < 6; i++) c.fillRect(i * 11, ch * 0.45 - r() * 14, 10, 40); }
      for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(30,20,10,${0.1 + r() * 0.2})`; c.fillRect(r() * cw, r() * ch, 3 + r() * 10, 2); }
    });
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), new THREE.MeshLambertMaterial({ map: t })));
  } else g.add(box(w - 0.1, h - 0.1, 0.01, lam(0x1a1612), 0, 0, -0.02));
  g.position.set(x, y, z); g.rotation.set(0, ry, tilt); return g;
}

export function wallClock(x: number, y: number, z: number, ry = 0): { group: THREE.Group; hand: THREE.Mesh } {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), new THREE.MeshLambertMaterial({ map: paint(64, 64, (c, w, h) => { c.fillStyle = '#d8d0b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2018'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; c.fillRect(w / 2 + Math.cos(a) * 24 - 1, h / 2 + Math.sin(a) * 24 - 1, 3, 3); } }) }));
  face.rotation.x = Math.PI / 2; g.add(face, new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16), lam(0x2a1c10)));
  const hand = box(0.012, 0.15, 0.01, lam(0x0a0806), 0, 0.07, 0.03); const pivot = new THREE.Mesh(new THREE.BufferGeometry()); pivot.add(hand);
  const hand2 = box(0.014, 0.1, 0.01, lam(0x0a0806), 0, 0.05, 0.03); hand2.rotation.z = 2.2; g.add(pivot, hand2);
  g.position.set(x, y, z); g.rotation.y = ry; return { group: g, hand: pivot };
}

export function bulb(x: number, y: number, z: number, color = 0xffc880): { group: THREE.Group; light: THREE.PointLight } {
  const g = new THREE.Group();
  g.add(box(0.01, 0.6, 0.01, lam(0x111111), 0, 0.3, 0));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow(color)); g.add(b);
  g.add(glowSprite('rgba(255,200,130,1)', 1.4, 0, 0, 0, 0.6));
  const light = new THREE.PointLight(color, 3, 8, 1); g.add(light);
  g.position.set(x, y, z); return { group: g, light };
}

export function bookshelf(x: number, y: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group(), wood = lam(0x3a2814);
  g.add(box(1.4, 2.0, 0.04, wood, 0, 1, -0.16), box(0.04, 2.0, 0.36, wood, -0.7, 1, 0), box(0.04, 2.0, 0.36, wood, 0.7, 1, 0));
  const r = rng(11), cols = [0x5a1a1a, 0x1a3a2a, 0x2a2a4a, 0x6a5a2a, 0x3a2a1a, 0x4a4a4a];
  for (let row = 0; row < 5; row++) {
    g.add(box(1.4, 0.04, 0.36, wood, 0, 0.05 + row * 0.45, 0));
    let px = -0.62;
    while (px < 0.6) { const bw = 0.04 + r() * 0.05, bh = 0.25 + r() * 0.12; if (r() < 0.12) { px += 0.12; continue; } const bk = box(bw, bh, 0.22, lam(cols[Math.floor(r() * cols.length)]), px + bw / 2, 0.07 + row * 0.45 + bh / 2, 0); if (r() < 0.15) bk.rotation.z = 0.3; g.add(bk); px += bw + 0.005; }
  }
  g.position.set(x, y, z); g.rotation.y = ry; return g;
}

export function rug(w: number, d: number, x: number, z: number, c1 = 0x5a2a2a, c2 = 0x2a2a3a): THREE.Mesh {
  const t = paint(64, 64, (g, cw, ch) => { g.fillStyle = '#' + c1.toString(16).padStart(6, '0'); g.fillRect(0, 0, cw, ch); g.strokeStyle = '#' + c2.toString(16).padStart(6, '0'); g.lineWidth = 4; g.strokeRect(6, 6, cw - 12, ch - 12); g.lineWidth = 2; g.strokeRect(14, 14, cw - 28, ch - 28); g.fillStyle = '#' + c2.toString(16).padStart(6, '0'); g.beginPath(); g.moveTo(cw / 2, 20); g.lineTo(cw - 20, ch / 2); g.lineTo(cw / 2, ch - 20); g.lineTo(20, ch / 2); g.fill(); const r = rng(3); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(r() * cw, r() * ch, 2, 2); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); return m;
}

export function backpack(color: number, x: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group(), m = lam(color), d = lam(0x1a1a1a);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 3, 8), m); body.scale.z = 0.7; body.position.y = 0.35; g.add(body);
  g.add(box(0.28, 0.2, 0.1, d, 0, 0.25, 0.17), box(0.04, 0.3, 0.02, d, -0.1, 0.4, 0.15), box(0.04, 0.3, 0.02, d, 0.1, 0.4, 0.15), box(0.34, 0.05, 0.2, m, 0, 0.62, 0));
  g.position.set(x, 0, z); g.rotation.set(0, ry, 0.12); return g;
}

export function sleepingBag(color: number, x: number, z: number, ry = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.3, 4, 10), lam(blotchTex([(color >> 16) & 255, (color >> 8) & 255, color & 255], [[20, 20, 20], [90, 90, 70]], [1, 1], 64, 5, 30)));
  m.rotation.set(0, ry, Math.PI / 2); m.scale.set(1, 1, 0.55); m.position.set(x, 0.16, z); return m;
}

export function cooler(x: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group(); g.add(box(0.7, 0.4, 0.4, lam(0x2a5a7a), 0, 0.2, 0), box(0.72, 0.05, 0.42, lam(0xd8d8d0), 0, 0.43, 0), box(0.08, 0.04, 0.04, lam(0x1a1a1a), 0.2, 0.47, 0.2));
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}

export function signpost(x: number, z: number, text: string, ry = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.12, 2.2, 0.12, lam(photoTex('Bark001', [1, 1])), 0, 1.1, 0));
  const t = paint(128, 48, (c, w, h) => { c.fillStyle = '#6a5636'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a120a'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.fillText(text, w / 2, 30); const r = rng(8); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(20,10,0,${r() * 0.3})`; c.fillRect(r() * w, r() * h, 6, 1); } });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.38, 0.05), [lam(0x4a3a20), lam(0x4a3a20), lam(0x4a3a20), lam(0x4a3a20), new THREE.MeshLambertMaterial({ map: t }), lam(0x3a2a16)]);
  board.position.set(0.3, 1.8, 0.07); board.rotation.z = 0.06; g.add(board);
  g.position.set(x, 0, z); g.rotation.y = ry; return g;
}

export function bones(x: number, z: number, n = 8, spread = 0.8, seed = 1): THREE.Group {
  const g = new THREE.Group(), m = lam(0xd8cdb0), r = rng(seed);
  for (let i = 0; i < n; i++) { const len = 0.12 + r() * 0.25, b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 5), m); b.rotation.set(Math.PI / 2, 0, r() * 6); b.position.set((r() - 0.5) * spread, 0.02, (r() - 0.5) * spread); b.add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), m)); g.add(b); }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), m); skull.scale.set(0.9, 0.8, 1.1); skull.position.set(spread * 0.2, 0.06, spread * 0.1); g.add(skull);
  g.add(box(0.03, 0.03, 0.03, lam(0x0a0806), spread * 0.2 - 0.03, 0.08, spread * 0.1 + 0.08), box(0.03, 0.03, 0.03, lam(0x0a0806), spread * 0.2 + 0.03, 0.08, spread * 0.1 + 0.08));
  g.position.set(x, 0, z); return g;
}

export function mushrooms(x: number, z: number, n = 6, seed = 4): THREE.Group {
  const g = new THREE.Group(), r = rng(seed), stem = lam(0xd8d0b0);
  for (let i = 0; i < n; i++) { const h = 0.06 + r() * 0.12, px = (r() - 0.5) * 0.5, pz = (r() - 0.5) * 0.5; g.add(box(0.012, h, 0.012, stem, px, h / 2, pz)); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.04 + r() * 0.03, 7, 5, 0, 6.3, 0, 1.6), lam(r() < 0.5 ? 0x9a2a1a : 0x8a7a5a)); cap.position.set(px, h, pz); g.add(cap); }
  g.position.set(x, 0, z); return g;
}

export function reeds(x: number, z: number, n = 30, spread = 2, seed = 6): THREE.Group {
  const g = new THREE.Group(), r = rng(seed), m = lam(0x4a5a30);
  for (let i = 0; i < n; i++) { const h = 0.6 + r() * 0.8, b = box(0.015, h, 0.015, m, (r() - 0.5) * spread, h / 2, (r() - 0.5) * spread * 0.4); b.rotation.z = (r() - 0.5) * 0.4; g.add(b); if (r() < 0.4) g.add(box(0.03, 0.16, 0.03, lam(0x3a2a1a), b.position.x, h, b.position.z)); }
  g.position.set(x, 0, z); return g;
}

export function dock(x: number, z: number, len = 6): THREE.Group {
  const g = new THREE.Group(), wood = lam(blotchTex([70, 55, 38], [[40, 30, 20], [100, 85, 60]], [1, 1], 64, 12, 30));
  for (let i = 0; i < len * 4; i++) g.add(box(1.3, 0.05, 0.2, wood, (i % 3 - 1) * 0.02, 0.35, -i * 0.24));
  for (let i = 0; i < len; i += 2) for (const sx of [-0.6, 0.6]) g.add(box(0.1, 1, 0.1, wood, sx, 0, -i * 0.96));
  g.position.set(x, 0, z); return g;
}

export function rowboat(x: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group(), m = lam(0x3a4a50), inner = lam(0x6a5a3a);
  g.add(box(1.0, 0.08, 2.4, inner, 0, 0.08, 0));
  for (const sx of [-0.5, 0.5]) { const side = box(0.06, 0.4, 2.4, m, sx, 0.25, 0); side.rotation.z = sx * 0.3; g.add(side); }
  g.add(box(1.0, 0.4, 0.06, m, 0, 0.25, 1.2), box(0.9, 0.05, 0.3, inner, 0, 0.3, 0.2), box(0.03, 0.03, 1.5, lam(0x6a4a2a), 0.4, 0.5, -0.4));
  g.position.set(x, 0, z); g.rotation.set(0, ry, 0.05); return g;
}

export function scratches(x: number, y: number, z: number, ry = 0): THREE.Mesh {
  const t = paint(64, 64, (g) => { g.strokeStyle = 'rgba(10,5,3,0.9)'; g.lineWidth = 2; const r = rng(2); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(8 + i * 14, 6); g.bezierCurveTo(14 + i * 14 + r() * 8, 22, 6 + i * 14, 40, 12 + i * 14 + r() * 10, 58); g.stroke(); } g.strokeStyle = 'rgba(90,6,6,0.8)'; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(9 + i * 14, 10); g.lineTo(11 + i * 14, 50); g.stroke(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; return m;
}

export function stalagmites(n: number, spread: [number, number], z0: number, z1: number, seed = 5): THREE.Group {
  const g = new THREE.Group(), r = rng(seed), m = lam(rockTex([1, 1]), { flatShading: true });
  for (let i = 0; i < n; i++) { const h = 0.3 + r() * 1.2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.12 + r() * 0.2, h, 6), m); c.position.set((r() < 0.5 ? -1 : 1) * (spread[0] + r() * spread[1]), h / 2, z0 + r() * (z1 - z0)); g.add(c); }
  return g;
}

/** Peeling wallpaper, water stains and a dark patch of mould, for walls. */
export function grime(w: number, h: number, x: number, y: number, z: number, ry = 0, seed = 1): THREE.Mesh {
  const t = paint(128, 128, (g, cw, ch) => {
    const r = rng(seed);
    for (let i = 0; i < 9; i++) { const px = r() * cw, py = r() * ch * 0.6, rr = 10 + r() * 30; const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(30,22,10,${0.35 + r() * 0.25})`); gr.addColorStop(1, 'rgba(30,22,10,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 5; i++) { const px = r() * cw; g.strokeStyle = `rgba(20,14,8,${0.2 + r() * 0.2})`; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(px, 0); g.lineTo(px + (r() - 0.5) * 12, ch * (0.4 + r() * 0.6)); g.stroke(); }
    g.fillStyle = 'rgba(120,100,70,0.5)'; g.beginPath(); g.moveTo(cw * 0.6, 0); g.lineTo(cw * 0.9, 0); g.lineTo(cw * 0.75, ch * 0.3); g.fill();   // a curl of peeling paper
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; return m;
}

// ───────── undergrowth and shadows ─────────
export function rocks(n: number, extent: number, avoid: (x: number, z: number) => boolean, seed = 3, size: [number, number] = [0.3, 1.2]): THREE.Group {
  const g = new THREE.Group(), r = rng(seed), m = lam(photoTex('Rock064', [1, 1]), { flatShading: true, color: 0x9aa0a0 });
  for (let i = 0, tries = 0; i < n && tries < n * 20; tries++) {
    const x = (r() - 0.5) * extent, z = (r() - 0.5) * extent; if (avoid(x, z)) continue; i++;
    const sz = size[0] + r() * (size[1] - size[0]);
    const rk = new THREE.Mesh(new THREE.IcosahedronGeometry(sz, 0), m); rk.scale.set(1 + r() * 0.5, 0.5 + r() * 0.4, 1 + r() * 0.4); rk.rotation.set(r(), r() * 6, r()); rk.position.set(x, sz * 0.18, z); g.add(rk);
  }
  return g;
}

export function ferns(n: number, extent: number, avoid: (x: number, z: number) => boolean, seed = 7): THREE.InstancedMesh {
  const r = rng(seed), m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 0.7, 5, 1, true), new THREE.MeshLambertMaterial({ color: 0x2a4a2a, side: THREE.DoubleSide }), n), dm = new THREE.Object3D();
  let i = 0;
  for (let tries = 0; i < n && tries < n * 20; tries++) {
    const x = (r() - 0.5) * extent, z = (r() - 0.5) * extent; if (avoid(x, z)) continue;
    const s = 0.6 + r() * 1.2; dm.rotation.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); dm.scale.set(s, s * (0.6 + r() * 0.6), s); dm.position.set(x, 0.25 * s, z); dm.updateMatrix(); m.setMatrixAt(i++, dm.matrix);
  }
  m.count = i; return m;
}

export function branches(n: number, extent: number, avoid: (x: number, z: number) => boolean, seed = 5): THREE.Group {
  const g = new THREE.Group(), r = rng(seed), m = lam(photoTex('Bark001', [1, 1]), { color: 0x6a5a4a });
  for (let i = 0, tries = 0; i < n && tries < n * 20; tries++) {
    const x = (r() - 0.5) * extent, z = (r() - 0.5) * extent; if (avoid(x, z)) continue; i++;
    const len = 0.8 + r() * 2.2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, len, 5), m); b.rotation.set(Math.PI / 2 - 0.1, 0, r() * 6); b.position.set(x, 0.07, z);
    const holder = new THREE.Group(); holder.position.set(x, 0.05, z); b.position.set(0, 0, 0); holder.rotation.y = r() * 6; holder.add(b); b.rotation.set(0, 0, Math.PI / 2); g.add(holder);
  }
  return g;
}

/** A shadow lying on the ground, drawn from the feet (far end) to the head (near end). kind 'wrong' has long arms and a lopsided antlered skull;
 *  'antlered' is the same thing seen plainly: drawn wide and bold, so it still reads stretched out at a low angle. */
export function groundShadow(kind: 'person' | 'wrong' | 'antlered', length: number, opacity = 0.7): THREE.Mesh {
  const W = 128, H = 256, t = tex(W, H, (c) => {
    c.clearRect(0, 0, W, H); c.filter = 'blur(2px)'; c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineCap = 'round';
    if (kind === 'person') {
      c.fillRect(54, 0, 8, 80); c.fillRect(66, 0, 8, 80);
      c.beginPath(); c.ellipse(64, 108, 17, 34, 0, 0, 6.3); c.fill();
      c.lineWidth = 7; c.beginPath(); c.moveTo(48, 90); c.lineTo(40, 140); c.moveTo(80, 90); c.lineTo(88, 140); c.stroke();
      c.beginPath(); c.ellipse(64, 158, 11, 13, 0, 0, 6.3); c.fill();
    } else if (kind === 'antlered') {
      const line = (w: number, p: number[]): void => { c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
      line(8, [56, 0, 58, 56]); line(8, [72, 0, 70, 56]);
      c.beginPath(); c.ellipse(64, 82, 15, 38, 0, 0, 6.3); c.fill(); line(16, [50, 108, 78, 108]);
      for (const s of [-1, 1]) {
        const X = (d: number): number => 64 + s * d;
        line(6, [X(15), 108, X(30), 76, X(33), 34]); for (const k of [-5, 0, 5]) line(2, [X(33), 34, X(33 + k), 20]);   // arms hang past the knees
        line(7, [X(5), 150, X(20), 166, X(38), 180, X(46), 204, X(42), 232]);                                              // main beam of the antler
        line(5, [X(20), 166, X(20), 192]); line(5, [X(38), 180, X(30), 212]); line(5, [X(46), 204, X(57), 222]); line(4, [X(33), 176, X(52), 176]);
      }
      line(9, [64, 108, 64, 134]); c.beginPath(); c.ellipse(64, 141, 10, 17, 0, 0, 6.3); c.fill();
    } else {
      c.fillRect(54, 0, 7, 50); c.fillRect(67, 0, 7, 50);
      c.beginPath(); c.ellipse(64, 80, 12, 34, 0, 0, 6.3); c.fill();
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(54, 56); c.bezierCurveTo(24, 90, 14, 150, 10, 232); c.stroke();             // arms that go on too long
      c.beginPath(); c.moveTo(74, 56); c.bezierCurveTo(104, 100, 112, 160, 120, 250); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(60, 60); c.bezierCurveTo(50, 120, 44, 170, 38, 244); c.stroke();
      for (const [x, y] of [[10, 232], [120, 250], [38, 244]]) { c.lineWidth = 2; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + k * 5, y + 9); c.stroke(); } }
      c.lineWidth = 6; c.beginPath(); c.moveTo(64, 112); c.lineTo(66, 132); c.stroke();                // neck
      c.beginPath(); c.ellipse(68, 156, 13, 25, 0.15, 0, 6.3); c.fill();                               // long skull
      c.beginPath(); c.ellipse(82, 140, 10, 14, 0, 0, 6.3); c.fill();                                  // the lump that should not be there
      c.beginPath(); c.ellipse(56, 172, 7, 10, 0, 0, 6.3); c.fill();
      c.lineWidth = 3;
      for (const [x1, y1, x2, y2] of [[62, 178, 36, 204], [36, 204, 22, 200], [36, 204, 30, 224], [74, 178, 98, 200], [98, 200, 108, 190], [98, 200, 102, 222], [68, 182, 66, 214]]) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    }
  });
  t.magFilter = t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(length / 2, length), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false, fog: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m;
}

/** The player's own arms, fixed to the camera so they come in from the edges of the screen, like a first-person game.
 *  The renderer glues the returned group to the camera every frame (see WorldDef.fp). */
export function fpHands(o: { monster?: boolean; bloody?: boolean; clip?: string; spread?: number; down?: number; reach?: number; pitch?: number; yaw?: number; size?: number } = {}): THREE.Group {
  const fp = new THREE.Group();
  const h = handsModel({ bloody: o.bloody, monster: o.monster, clip: o.clip, gap: o.spread ?? 0.34 });
  h.rotation.set(Math.PI / 2 - (o.pitch ?? 0.35), 0, 0);        // forearms point forward, tipped down a little
  h.position.set(0, -(o.down ?? 0.38), -(o.reach ?? 0.1));
  h.scale.setScalar(o.size ?? 1.15);
  const lamp = new THREE.PointLight(0xffe0c0, o.monster ? 0.3 : 0.8, 2.5); lamp.position.set(0, 0.1, 0.2);   // so they are never lost in the dark
  fp.add(h, lamp);
  return fp;
}

/** His own arms, the way the lake shows them to him: long, pale, clawed. Hung off the camera like fpHands, the body stays
 *  out of sight behind the lens and only the arms come in from the bottom of the screen. */
export function fpCreatureArms(o: { spread?: number; down?: number; pitch?: number } = {}): THREE.Group {
  const fp = new THREE.Group(), holder = new THREE.Group(); fp.add(holder);
  const m = glbModel('creature/creature.glb', { gain: 1.6, onLoad: (c) => {
    const X = new THREE.Vector3(1, 0, 0), bones: Record<string, THREE.Object3D> = {};
    c.traverse((n) => { if ((n as THREE.Bone).isBone) bones[n.name] = n; });
    c.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { rotW(bones[`UpperArm${s}`], X, Math.PI / 2 - (o.pitch ?? 0.3)); rotW(bones[`ForeArm${s}`], X, 0.15); }
    c.updateMatrixWorld(true);
  } });
  m.rotation.y = Math.PI; m.scale.x = (o.spread ?? 1);            // turned to face away from us; the arms reach out ahead
  m.position.set(0, -(o.down ?? 0.4) - 1.75, 0.25);               // shoulders just below and behind the camera
  holder.add(m);
  const lamp = new THREE.PointLight(0xc8d8ff, 0.9, 2.5); lamp.position.set(0, 0.1, 0.2); fp.add(lamp);
  return fp;
}
