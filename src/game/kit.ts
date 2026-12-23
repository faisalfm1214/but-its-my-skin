import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Building blocks for the 3D worlds: procedural textures and low-poly props. No model files needed. */

export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

type G2 = CanvasRenderingContext2D;
export function tex(w: number, h: number, draw: (g: G2, w: number, h: number) => void, rep: [number, number] = [1, 1]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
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
export const rockTex = (rep: [number, number] = [4, 4]): THREE.CanvasTexture => tex(64, 64, (g, w, h) => {
  const r = rng(9); g.fillStyle = '#34343a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const v = 30 + r() * 50; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 5); }
}, rep);

export const lam = (color: number | THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial =>
  new THREE.MeshLambertMaterial(typeof color === 'number' ? { color, ...extra } : { map: color, ...extra });
export const glow = (color: number, extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color, fog: false, ...extra });

export function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); return mesh;
}

export function ground(size: number, base: [number, number, number], y = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(noiseTex(base, 26, [size / 4, size / 4])));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
}

/** A ring of pines as two instanced meshes. `avoid` carves out clearings and paths. */
export function forest(n: number, extent: number, avoid: (x: number, z: number) => boolean, seed = 11, tint = 0x86a68c): THREE.Group {
  const r = rng(seed), g = new THREE.Group();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 5), lam(barkTex()), n);
  const lay1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.6, 6), lam(noiseTex([60, 96, 66], 24, [1, 1], 16), { color: tint }), n);
  const lay2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 2.2, 6), lam(noiseTex([60, 96, 66], 24, [1, 1], 16), { color: tint }), n);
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), glow(0xe8f0ff)); m.position.set(x, y, z); g.add(m);
  const l = new THREE.DirectionalLight(0x7f96d8, light); l.position.set(x, y, z); g.add(l);
  return g;
}

// ───────── people ─────────
export interface Look { skin: number; hair: number; jacket: number; shirt: number; pants: number; beard?: boolean; hat?: number; ponytail?: boolean }
export const MARCUS: Look = { skin: 0x7a4a2e, hair: 0x1a120d, jacket: 0x4a5a38, shirt: 0x8a2a2a, pants: 0x2f3a52, beard: true };
export const DANI: Look = { skin: 0xd4a07c, hair: 0x6a3a22, jacket: 0xa8682a, shirt: 0xdcd6c6, pants: 0x1e222a, hat: 0x2f6068, ponytail: true };

const face = (look: Look, scared: boolean): THREE.CanvasTexture => tex(24, 24, (g, w, h) => {
  const c = (n: number): string => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = c(look.skin); g.fillRect(0, 0, w, h);
  g.fillStyle = c(look.hair); g.fillRect(0, 0, w, 5);
  if (look.beard) { g.fillRect(0, 15, w, 9); g.fillStyle = c(look.skin); g.fillRect(8, 17, 8, 2); g.fillStyle = '#5a2a22'; g.fillRect(9, 18, 6, 1); }
  g.fillStyle = '#f4f0e8'; g.fillRect(5, 9, scared ? 5 : 4, scared ? 5 : 3); g.fillRect(14, 9, scared ? 5 : 4, scared ? 5 : 3);
  g.fillStyle = '#120c0a'; g.fillRect(scared ? 7 : 6, scared ? 11 : 10, 2, 2); g.fillRect(scared ? 16 : 15, scared ? 11 : 10, 2, 2);
  g.fillStyle = c(look.hair); g.fillRect(4, scared ? 6 : 7, 6, 1); g.fillRect(14, scared ? 6 : 7, 6, 1);
  if (!look.beard) { g.fillStyle = scared ? '#2a0a0a' : '#9a5a4a'; if (scared) g.fillRect(9, 16, 6, 6); else g.fillRect(9, 18, 6, 1); }
  if (look.hat) { g.fillStyle = c(look.hat); g.fillRect(0, 0, w, 5); }
}, [1, 1]);

export interface Person extends THREE.Group { armL: THREE.Group; armR: THREE.Group; head: THREE.Mesh }
export function person(look: Look, opts: { sit?: boolean; scared?: boolean } = {}): Person {
  const g = new THREE.Group() as Person;
  const skin = lam(look.skin), hair = lam(look.hair), jacket = lam(look.jacket), shirt = lam(look.shirt), pants = lam(look.pants);
  const hipY = opts.sit ? 0.0 : 0.8;
  if (opts.sit) {
    g.add(box(0.2, 0.18, 0.5, pants, -0.12, 0.48, 0.25), box(0.2, 0.18, 0.5, pants, 0.12, 0.48, 0.25));
    g.add(box(0.17, 0.48, 0.17, pants, -0.12, 0.24, 0.48), box(0.17, 0.48, 0.17, pants, 0.12, 0.24, 0.48));
  } else {
    g.add(box(0.2, 0.8, 0.22, pants, -0.12, 0.4, 0), box(0.2, 0.8, 0.22, pants, 0.12, 0.4, 0));
  }
  const ty = (opts.sit ? 0.5 : hipY) + 0.32;
  g.add(box(0.5, 0.64, 0.28, jacket, 0, ty, 0), box(0.2, 0.3, 0.02, shirt, 0, ty + 0.14, 0.15));
  const mkArm = (x: number): THREE.Group => {
    const a = new THREE.Group(); a.position.set(x, ty + 0.26, 0);
    a.add(box(0.14, 0.58, 0.15, jacket, 0, -0.27, 0), box(0.12, 0.12, 0.12, skin, 0, -0.6, 0)); return a;
  };
  g.armL = mkArm(-0.33); g.armR = mkArm(0.33); g.add(g.armL, g.armR);
  const hy = ty + 0.32 + 0.16;
  const fm = lam(face(look, Boolean(opts.scared)));
  g.head = box(0.26, 0.28, 0.26, [skin, skin, hair, skin, fm, hair], 0, hy + 0.12, 0);
  g.add(g.head);
  g.add(box(0.28, 0.1, 0.28, hair, 0, hy + 0.27, -0.01));
  if (look.hat) g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.14, 8), lam(look.hat)), box(0.02, 0.02, 0.02, hair, 0, 0, 0));
  if (look.hat) { const hat = g.children[g.children.length - 2]; hat.position.set(0, hy + 0.3, 0); g.remove(g.children[g.children.length - 1]); }
  if (look.ponytail) g.add(box(0.1, 0.34, 0.1, hair, 0, hy - 0.02, -0.18));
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
export function antlers(s = 1): THREE.Group {
  const g = new THREE.Group(), m = lam(0x0a0808);
  for (const side of [-1, 1]) {
    const main = box(0.04 * s, 0.7 * s, 0.04 * s, m, side * 0.18 * s, 0.34 * s, 0); main.rotation.z = -side * 0.5; g.add(main);
    for (let i = 0; i < 3; i++) { const t = box(0.03 * s, 0.34 * s, 0.03 * s, m, side * (0.28 + i * 0.1) * s, (0.5 + i * 0.2) * s, 0); t.rotation.z = side * (0.4 - i * 0.2); g.add(t); }
  }
  return g;
}
export function creature(): { group: THREE.Group; animate: (t: number) => void } {
  const g = new THREE.Group(), m = lam(0x050404), eye = glow(0xff2a1a);
  g.add(box(0.5, 0.4, 1.3, m, 0, 0.7, 0));
  const head = box(0.3, 0.3, 0.4, m, 0, 0.95, 0.8); g.add(head);
  head.add(box(0.05, 0.05, 0.02, eye, -0.08, 0.04, 0.21), box(0.05, 0.05, 0.02, eye, 0.08, 0.04, 0.21));
  const a = antlers(1.3); a.position.set(0, 1.05, 0.75); a.rotation.x = 0.3; g.add(a);
  const limbs: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) { const l = box(0.1, 0.8, 0.1, m, x, 0.4, z); l.geometry.translate(0, -0.2, 0); l.position.y = 0.7; g.add(l); limbs.push(l); }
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
  g.add(box(0.07, 0.04, 0.02, glow(color), -0.1, 0, 0), box(0.07, 0.04, 0.02, glow(color), 0.1, 0, 0));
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
export const SNAP: [number, number] = [320, 180];   // vertices wobble on a coarse grid, like the old consoles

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
        if (old.map) { old.map.magFilter = old.map.minFilter = THREE.NearestFilter; old.map.generateMipmaps = false; }
        const nm = new THREE.MeshLambertMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : old.color });
        ps1(nm); m.material = nm;
      });
      return g.scene;
    });
    cache.set(name, p);
  }
  return p;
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
