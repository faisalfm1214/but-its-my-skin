import * as THREE from 'three';
import type { Cond } from '../engine/types';
import {
  DANI, MARCUS, bloodSplat, box, campfire, clawPrint, decal, eyesPair, forest, glow, ground, lam,
  marcusModel, glbModel, daniModel, creatureModel, fpHands, photoTex, groundShadow, wallClock, bulb, backpack, signpost, bones, mushrooms, scratches, person, place, rng, rockTex, stars, tex,
} from './kit';

/** A 3D location: what to build, where the camera stands, and where the tappable things are. */
export interface WorldDef {
  root: THREE.Object3D;
  key?: string;                                // views sharing a key glide into each other instead of fading in
  cam: { pos: [number, number, number]; look: [number, number, number]; fov?: number; yaw?: number; pitch?: number; live?: boolean };
  bg: number;
  fog?: [number, number];                      // colour, density
  hot: Record<string, [number, number, number, number]>; // hotspot id -> x, y, z, radius
  lift?: number;                               // fill light: how much sky bounces into the dark (default 0.6)
  torch?: boolean;                             // a flashlight beam follows the pointer
  torchDim?: number;                           // beam strength before the flashlight is on (default 1.2)
  shadows?: boolean;
  speakers?: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }>;   // cut to a close-up when this character talks
  /** first-person arms: kept glued to the camera by the renderer */
  fp?: THREE.Object3D;
  update?: (t: number, dt: number, check: (c?: Cond) => boolean) => void;
}
export type WorldBuilder = () => WorldDef;

const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };
const night = (root: THREE.Object3D, amb = 0x2a3a60, ambI = 0.9): void => { root.add(new THREE.AmbientLight(amb, ambI), stars()); };

/** Time since a flag turned on, for one-shot animations. */
const since = () => { let t0: number | null = null; return (on: boolean, t: number): number => { if (!on) { t0 = null; return -1; } if (t0 === null) t0 = t; return t - t0; }; };

// ───────── 1. the cabin: Marcus and Dani on the couch ─────────
const livingroom: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0xffd9b0, 1.0));
  root.add(glbModel('house/house.glb', { gain: 1.8, hide: (n) => n.startsWith('flame') }));
  const fire = campfire(); fire.group.position.set(3.0, 0.1, -0.6); fire.group.scale.setScalar(0.7); root.add(fire.group);
  const m = Object.assign(marcusModel({ sit: true }), { head: new THREE.Group(), armL: new THREE.Group(), armR: new THREE.Group() }) as ReturnType<typeof person>; m.position.set(-0.55, 0.1, -2.55); root.add(m);
  const d = daniModel({ sit: true }); d.position.set(0.55, 0.08, -2.55); root.add(d);
  const clk = wallClock(2.3, 2.1, -2.94); root.add(clk.group);
  const hang = bulb(0, 2.5, -0.8); hang.group.children.forEach((c) => { if (!(c as THREE.Light).isLight) c.visible = false; }); root.add(hang.group);
  const lampL = new THREE.PointLight(0xffd8a0, 2.2, 7, 1.5); lampL.position.set(-1.85, 1.1, -2.3); root.add(lampL);
  place(root, 'Lantern_01', { x: 0.55, y: 0.44, z: -1.2, h: 0.28 });
  place(root, 'boombox', { x: 3.15, y: 1.72, z: 0.3, h: 0.4, ry: Math.PI * 1.5 + 0.2 });
  place(root, 'ArmChair_01', { x: 2.3, z: 0.7, h: 0.95, ry: -1.9 });
  place(root, 'Television_01', { x: -3.22, y: 0.45, z: 1.4, h: 0.5, ry: Math.PI / 2 });
  place(root, 'mantel_clock_01', { x: 3.15, y: 1.72, z: -1.3, h: 0.3, ry: -Math.PI / 2 });
  const key = new THREE.PointLight(0xffa860, 3.2, 12, 1.5); key.position.set(2.7, 0.55, -0.6); root.add(key);
  const soft = new THREE.PointLight(0xffc890, 1.8, 10, 1.5); soft.position.set(0, 1.8, -0.5); root.add(soft);
  return {
    root, lift: 0.9, bg: 0x1a1210, hot: {}, shadows: false,
    speakers: { MARCUS: { pos: [-0.05, 1.12, -0.7], look: [-0.55, 1.1, -2.55], fov: 30 }, DANI: { pos: [1.15, 1.12, -0.65], look: [0.55, 1.1, -2.55], fov: 30 } },
    cam: { pos: [0, 1.15, 2.2], look: [0, 0.95, -1.3], fov: 52, yaw: 0.6, pitch: 0.3 },
    update: (t) => { fire.update(t); hang.light.intensity = 16 + Math.sin(t * 1.3) * 0.6; clk.hand.rotation.z = -t * 0.9; key.intensity = 5 * (2 + Math.sin(t * 15) * 0.4); m.head.rotation.y = Math.sin(t * 0.5) * 0.12; d.head.rotation.y = Math.sin(t * 0.43 + 1) * 0.12; },
  };
};

// ───────── 2. packing: the bedroom ─────────
const house: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0xc8c4d8, 0.6));
  const gear = new Map<string, THREE.Object3D>();
  root.add(glbModel('bedroom/bedroom.glb', { gain: 1.0, onLoad: (m) => m.traverse((c) => { if (c.name.startsWith('pack_') && c.name !== 'pack_body') gear.set(c.name.slice(5), c); }) }));
  const lamp = new THREE.PointLight(0xffb060, 1.6, 5, 1.5); lamp.position.set(1.6, 1.2, -2.0); root.add(lamp);
  const day = new THREE.PointLight(0x9ab0d8, 1.6, 8, 1.5); day.position.set(-0.15, 1.8, -2.1); root.add(day);
  const fill = new THREE.PointLight(0xd8c8c0, 1.0, 9, 1.5); fill.position.set(0, 2.3, 0.6); root.add(fill);
  return {
    root, lift: 0.6, bg: 0x10121c, shadows: false,
    cam: { pos: [0, 1.6, 2.2], look: [0, 0.55, -1.4], fov: 55, yaw: 0.45, pitch: 0.25 },
    hot: {
      flashlight: [1.05, 0.83, -2.2, 0.2], map: [-1.45, 0.6, -1.87, 0.28], first_aid_kit: [-1.12, 0.14, -1.05, 0.24],
      rope: [-0.62, 0.08, -0.72, 0.22], water_bottle: [1.42, 0.95, -2.14, 0.14], matches: [0.7, 0.06, -0.8, 0.2],
      sleeping_bag: [1.25, 0.18, -1.15, 0.34], backpack: [0.05, 0.3, -1.2, 0.3], door: [2.35, 1.1, -2.7, 0.5],
    },
    update: (_t, _dt, check) => { gear.forEach((o, id) => { o.visible = !check({ flags: [`packed_${id}`] }); }); },
  };
};

// ───────── 3 and 4. the car: back seat, middle ─────────
const car: WorldBuilder = () => {
  const root = new THREE.Group();
  const dusk = new THREE.Color(0x3a2a40);
  root.add(new THREE.AmbientLight(0x8a98c8, 1.9));
  // road and trees streaming past
  const roadTex = tex(8, 64, (g, w, h) => { g.fillStyle = '#4a4c56'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d070'; g.fillRect(3, 6, 2, 26); g.fillStyle = '#aaa'; g.fillRect(0, 0, 1, h); g.fillRect(7, 0, 1, h); }, [1, 40]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 160), new THREE.MeshLambertMaterial({ map: roadTex }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, -0.25, -70); root.add(road);
  root.add(at(ground(300, [41, 60, 46]), 0, -0.3, -60));
  const trees = forest(0, 1, () => false);
  const N = 70, r = rng(5);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.2, 7, 5), lam(0x2a1f17), N);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 6, 6), lam(0x16281c), N);
  const pts: { x: number; z: number }[] = [];
  for (let i = 0; i < N; i++) pts.push({ x: (r() < 0.5 ? -1 : 1) * (3.9 + r() * 8), z: -r() * 90 });
  trees.add(trunk, crown); root.add(trees);
  const dm = new THREE.Object3D();
  // the cabin is the baked Blender car: seats, dash, console, doors, pillars, headliner
  root.add(glbModel('car/car.glb', { gain: 1.05, hide: (n) => n === 'freshener' || n === 'freshener_cord' }));
  const m = person(MARCUS, { sit: true }); m.position.set(-0.5, 0.12, -0.4); m.rotation.y = Math.PI; root.add(m);
  const d = person(DANI, { sit: true }); d.position.set(0.5, 0.12, -0.4); d.rotation.y = Math.PI; root.add(d);
  m.armL.rotation.x = -1.2; m.armR.rotation.x = -1.2;
  const head = new THREE.SpotLight(0xfff0c8, 3, 40, 0.5, 0.5, 1); head.position.set(0, 0.7, -1.5); head.target.position.set(0, -0.2, -16); root.add(head, head.target);
  const dash = new THREE.PointLight(0x40a0ff, 0.5, 3); dash.position.set(0, 0.9, -1.0); root.add(dash);
  const fresh = box(0.08, 0.14, 0.01, lam(0x2a8a3a), 0.3, 1.5, -1.58); root.add(fresh);          // pine air freshener
  root.add(box(0.3, 0.1, 0.4, lam(0x6a5a3a), 0.2, 0.37, 0.3), box(0.18, 0.18, 0.18, lam(0x8a2a2a), -0.5, 0.42, 0.7), box(0.12, 0.02, 0.2, lam(0xd8d0b0), 0.5, 0.36, 0.9));   // bag, cup, trash
  const cabinL = new THREE.PointLight(0xb4c0e0, 1.4, 7); cabinL.position.set(0, 1.5, 0.2); root.add(cabinL);
  const c = creatureModel(); c.group.visible = false; root.add(c.group);
  const crossT = since();
  let speed = 11;
  return {
    root, lift: 0.8, bg: 0x3a2a40, fog: [0x3a2a40, 0.022],
    speakers: { MARCUS: { pos: [-0.12, 1.32, 0.55], look: [-0.5, 1.28, -0.5], fov: 38 }, DANI: { pos: [0.12, 1.32, 0.55], look: [0.5, 1.28, -0.5], fov: 38 } },
    hot: { marcus: [-0.5, 1.15, -0.4, 0.34], dani: [0.5, 1.15, -0.4, 0.34], radio: [0, 0.82, -1.08, 0.22], windshield: [0, 1.0, -12, 2.2] },
    cam: { pos: [0, 1.25, 0.8], look: [0, 1.12, -9], fov: 72, yaw: 1.0, pitch: 0.3 },
    update: (t, dt, check) => {
      const dark_ = check({ flags: ['dark'] });
      speed = 11;
      for (let i = 0; i < N; i++) { pts[i].z += speed * dt; if (pts[i].z > 4) pts[i].z -= 94; dm.rotation.set(0, 0, 0); dm.position.set(pts[i].x, 3.5, pts[i].z); dm.updateMatrix(); trunk.setMatrixAt(i, dm.matrix); dm.position.y = 6.5; dm.updateMatrix(); crown.setMatrixAt(i, dm.matrix); }
      trunk.instanceMatrix.needsUpdate = true; crown.instanceMatrix.needsUpdate = true;
      roadTex.offset.y = (roadTex.offset.y - speed * dt * (40 / 160)) % 1;
      const par = root.parent as THREE.Scene | null, f = par?.fog as THREE.FogExp2 | undefined, bgc = par?.background as THREE.Color | undefined;
      const target = dark_ ? 0x05060c : 0x3a2a40;
      dusk.lerp(new THREE.Color(target), 0.05); if (bgc) bgc.copy(dusk); if (f) { f.color.copy(dusk); f.density = dark_ ? 0.06 : 0.028; }
      head.intensity = 5 * (dark_ ? 6 : 3);
      fresh.rotation.z = Math.sin(t * 2.2) * 0.25;
      const a = crossT(check({ flags: ['cross'] }), t);
      c.group.visible = a >= 0 && a < 1.4;
      if (c.group.visible) { const k = a / 1.3; c.group.position.set(-7 + k * 14, 0, -8); c.group.rotation.y = Math.PI / 2; c.animate(t); }
    },
  };
};

// ───────── 5. the campsite, and the dark beyond the fire ─────────
const campWorld = (away: boolean): WorldBuilder => () => {
  const root = new THREE.Group();
  night(root);
  root.add(glbModel('camp/camp.glb', { gain: 2.4, hide: (n) => n === 'flame' }));
  const fire = campfire(); root.add(fire.group);
  place(root, 'Lantern_01', { x: -3.1, z: 0.6, h: 0.4 });
  place(root, 'hatchet', { x: -1.9, y: 0.5, z: 0.7, h: 0.4, ry: 0.4 }); place(root, 'metal_jerrycan_green', { x: 3.4, z: -2.7, h: 0.4, ry: 0.3 });
  root.add(mushrooms(-5, 1.5), bones(7, 3, 6, 1.2, 4), signpost(-6.5, 3.2, 'CAMP 3', 0.5));
  const m = Object.assign(marcusModel(), { head: new THREE.Group(), armL: new THREE.Group(), armR: new THREE.Group() }) as ReturnType<typeof person>; m.position.set(-1.7, 0, -1.1); m.rotation.y = 0.5; root.add(m);
  const d = daniModel(); d.position.set(1.9, 0, -0.9); d.rotation.y = -0.5; root.add(d);
  // the fire throws long shadows. In the away view, one of them has nobody standing in it.
  const awayDir = (x: number, z: number): number => Math.atan2(-x, -z);
  for (const [x, z] of [[-1.7, -1.1], [1.9, -0.9]] as const) { const sh = groundShadow('person', 4.6, 0.8); const ang = Math.atan2(x, z); sh.rotation.z = ang; sh.position.set(x + Math.sin(ang) * 2.3, 0.03, z + Math.cos(ang) * 2.3); root.add(sh); }
  if (away) for (const [x, z, r] of [[5.2, 9.0, 0.4], [12.2, 4.2, 0.45]] as const) root.add(box(r, 9, r, lam(photoTex('Bark001', [1, 3])), x, 4.5, z));   // trunks to peer round
  const wrong = groundShadow('wrong', 4.4, 0.9); wrong.visible = away; { const wx = 2.0, wz = 1.7; const ang = Math.atan2(wx, wz); wrong.rotation.z = ang; wrong.position.set(wx + Math.sin(ang) * 2.2, 0.03, wz + Math.cos(ang) * 2.2); } root.add(wrong);
  void awayDir;
  return {
    root, key: 'camp', speakers: away ? undefined : { MARCUS: { pos: [-0.4, 1.55, 1.5], look: [-1.7, 1.5, -1.1], fov: 30 }, DANI: { pos: [0.7, 1.5, 1.6], look: [1.9, 1.5, -0.9], fov: 30 } }, bg: 0x1c2c48, fog: [0x16243c, 0.062], shadows: false,
    cam: away ? { pos: [9.8, 1.4, 9.2], look: [-0.5, 0.7, -0.5], fov: 48, yaw: 0.8, pitch: 0.3 } : { pos: [0.4, 1.55, 5.2], look: [0, 1.1, -1], fov: 58, yaw: 0.9, pitch: 0.3 },
    hot: (away ? { shadow: [3.3, 0.1, 2.9, 1.6], back: [0, 0.4, 0, 1.6] } : { marcus: [-1.7, 1.25, -1.1, 0.5], dani: [1.9, 1.2, -0.9, 0.45], fire: [0, 0.5, 0, 0.8], tent: [-4.2, 0.8, -1.4, 1.4] }) as Record<string, [number, number, number, number]>,
    update: (tt) => { fire.update(tt); m.head.rotation.y = Math.sin(tt * 0.7) * 0.25; d.head.rotation.y = Math.sin(tt * 0.6 + 2) * 0.25; if (away) { wrong.scale.x = 1 + Math.sin(tt * 0.35) * 0.05; (wrong.material as THREE.MeshBasicMaterial).opacity = 0.8 + Math.sin(tt * 0.6) * 0.1; } },
  };
};

// ───────── 6. the trail and its fork ─────────
const trail: WorldBuilder = () => {
  const root = new THREE.Group();
  night(root, 0x3a4c70, 1.0);
  root.add(glbModel('trail/trail.glb', { gain: 2.6 }));
  const torch = new THREE.PointLight(0x9fb4d8, 0.7, 12); torch.position.set(0, 2.5, 1); root.add(torch);
  return {
    root, lift: 0.9, bg: 0x1c2e4a, fog: [0x1c2e4a, 0.03], torch: true,
    cam: { pos: [0, 1.6, 0], look: [0, 1.3, -12], fov: 60, yaw: 0.8, pitch: 0.3 },
    hot: { left: [-5, 1.5, -20, 2.2], right: [5, 1.5, -20, 2.2] },
  };
};

// ───────── caves ─────────

const caveEntrance: WorldBuilder = () => {
  const root = new THREE.Group();
  night(root, 0x3a4c70, 0.9);
  root.add(glbModel('caves/entrance.glb', { gain: 3.2 }));
  const rock = lam(rockTex([6, 3]), { flatShading: true });
  root.add(bones(2.4, -5.5, 9, 1.6, 7), mushrooms(-2, -6), scratches(-1.3, 1.5, -8.3, 0), scratches(1.4, 2.4, -8.3, 0), backpack(0x8a3a2a, -4.7, -4.4, 0.5));
  const d = daniModel({ sit: true }); d.position.set(-3.6, 0.2, -5); d.rotation.y = 0.35; root.add(d);
  root.add(box(1.4, 0.7, 1.2, rock, -3.6, 0.35, -5.3));
  const torch = new THREE.PointLight(0x8aa0c8, 1.0, 14); torch.position.set(0, 2.2, 1); root.add(torch);
  return {
    root, lift: 0.9, bg: 0x1a2230, fog: [0x1c2638, 0.025], torch: true,
    cam: { pos: [0, 1.6, 0], look: [0, 1.5, -9], fov: 60, yaw: 0.8, pitch: 0.3 },
    hot: { dani: [-3.6, 1.2, -5, 0.8], in: [0, 1.6, -9.3, 1.8] },
    update: (t) => { d.head.rotation.y = Math.sin(t * 0.4) * 0.2; },
  };
};

const cave: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x4a7a6a, 1.1), glbModel('caves/cave.glb', { gain: 2.2 }));
  const glowL = new THREE.PointLight(0xff7a30, 3.4, 26, 1.4); glowL.position.set(0, 1.4, -21); root.add(glowL);
  const r = rng(13);
  root.add(bones(-0.8, -8, 10, 1.4, 5), bones(0.9, -13, 7, 1.2, 9), mushrooms(1.3, -3, 7));
  // bats: small flapping shapes
  const batMat = glow(0x07040a), eyeM = glow(0xff3b30);
  const bats = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group(), l = box(0.28, 0.02, 0.16, batMat), rr = box(0.28, 0.02, 0.16, batMat);
    l.geometry.translate(-0.14, 0, 0); rr.geometry.translate(0.14, 0, 0); g.add(l, rr, box(0.06, 0.06, 0.1, batMat), box(0.015, 0.015, 0.01, eyeM, -0.015, 0.01, -0.06), box(0.015, 0.015, 0.01, eyeM, 0.015, 0.01, -0.06));
    g.position.set((r() - 0.5) * 3, 1.6 + r() * 0.9, -3 - r() * 15); root.add(g); return { g, l, rr, ph: i * 1.7, x: g.position.x, y: g.position.y, z: g.position.z };
  });
  const torch = new THREE.PointLight(0xc8d0e0, 0.5, 8); torch.position.set(0, 1.5, 0.5); root.add(torch);
  return {
    root, lift: 0.7, bg: 0x0c1412, fog: [0x0a0508, 0.05], torch: true,
    cam: { pos: [0, 1.5, 0], look: [0, 1.4, -12], fov: 62, yaw: 0.8, pitch: 0.35 },
    hot: { bats: [0, 2.2, -7, 2], blood: [-0.6, 0.1, -3.4, 0.9], deeper: [0, 1.8, -23, 2.4] },
    update: (t) => { glowL.intensity = 5 * (3.2 + Math.sin(t * 9) * 0.3); bats.forEach((b) => { b.l.rotation.z = Math.sin(t * 16 + b.ph) * 0.9; b.rr.rotation.z = -Math.sin(t * 16 + b.ph) * 0.9; b.g.position.set(b.x + Math.sin(t * 0.7 + b.ph) * 0.8, b.y + Math.sin(t * 1.3 + b.ph) * 0.2, b.z + Math.cos(t * 0.5 + b.ph) * 0.8); }); },
  };
};

const wetHands: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x3a6a60, 1.0), glbModel('caves/cave.glb', { gain: 2.2 }));
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.8, 7, 5), lam(0x050505)); lump.scale.set(1.6, 0.35, 0.7); lump.position.set(-1.5, 0.15, -3.6); lump.rotation.y = 0.5; root.add(lump);
  root.add(box(0.2, 0.12, 0.45, lam(0x0a0806), -0.55, 0.08, -3.25));                     // a boot, maybe
  place(root, 'vintage_flashlight', { x: 0.7, z: -1.0, w: 0.3, ry: -0.6 });
  const fp = fpHands({ bloody: true, clip: 'idle', spread: 0.3, down: 0.5, pitch: 0.55, size: 1.25 }); root.add(fp);
  const fill = new THREE.PointLight(0x7a8aa0, 1.0, 5); fill.position.set(0, 1.2, 0.3); root.add(fill);
  return {
    fp,
    root, lift: 0.55, bg: 0x0a1214, fog: [0x0a1214, 0.07],
    cam: { pos: [0, 0.75, 0.6], look: [-0.3, 0.1, -2.6], fov: 62, yaw: 0.35, pitch: 0.25 },
    hot: { hands: [0, 0.2, -0.55, 0.45], light: [0.7, 0.07, -1.0, 0.25], marcus: [-1.3, 0.3, -2.8, 1.1] },
  };
};

const body: WorldBuilder = () => {
  const root = new THREE.Group();
  const amb = new THREE.AmbientLight(0x3a6a60, 1.0), hemi = new THREE.HemisphereLight(0x8aa4cc, 0x3a2a22, 0);
  root.add(amb, hemi, glbModel('caves/deeper.glb', { gain: 2.2 }));
  const rain = new THREE.SpotLight(0xb8e0d4, 9, 14, 0.55, 0.7, 1); rain.position.set(0, 6, -2.2); rain.target.position.set(0, 0, -2.4); root.add(rain, rain.target);
  const streaks: THREE.Mesh[] = [];
  const rr = rng(2);
  for (let i = 0; i < 40; i++) { const s_ = box(0.01, 0.5, 0.01, glow(0x9fd0c8, { transparent: true, opacity: 0.4 }), (rr() - 0.5) * 2.2, rr() * 5, -2.4 + (rr() - 0.5) * 2.2); root.add(s_); streaks.push(s_); }
  root.add(bones(2.2, -2.2, 8, 1.2, 3), bones(-2.4, -4.5, 6, 1.4, 4), mushrooms(-2, -1.5, 6));
  // Marcus lies across the frame, head to the right, face up
  const dead = glbModel('marcus_dead/marcus_dead.glb', { gain: 1.5 }); dead.rotation.y = -Math.PI / 2; dead.position.set(-1.1, 0, -2.3); root.add(dead);
  const glowR = new THREE.PointLight(0xc03020, 1.6, 4); glowR.position.set(0, 0.7, -2.2); root.add(glowR);
  const eye = eyesPair(4.9, 0.5, -7.6, 0xff2a1a); root.add(eye);
  const torch = new THREE.PointLight(0xc0d0e0, 0.9, 9); torch.position.set(0, 1.4, 0.3); root.add(torch);
  let rev = 0;
  return {
    root, lift: 0.05, bg: 0x020404, fog: [0x020404, 0.05], torch: true, torchDim: 0.15,
    cam: { pos: [0.4, 1.7, -0.1], look: [0.15, 0.1, -2.3], fov: 56, yaw: 0.6, pitch: 0.3 },
    hot: { marcus: [-0.2, 0.2, -2.3, 1.4], watch: [-1.5, 0.2, -2.0, 0.35], tunnel: [4.9, 0.6, -7.6, 1.3], leave: [-3.4, 1.0, -1, 1.0] },
    update: (t, _dt, check) => {
      const on = check({ flags: ['revealed'] }); rev = on ? 1 : 0;
      // pitch dark until the light finds him. Then all of it at once.
      amb.intensity = 2.4 * (rev ? 1 : 0.03); hemi.intensity = rev ? 0.9 : 0;
      rain.intensity = 45 * (rev ? 1 : 0); dead.traverse((o) => { if (o.userData.decal) o.visible = on; }); glowR.intensity = 8 * (rev ? 1 : 0); torch.intensity = 4.5 * (rev ? 1 : 0.02);
      eye.visible = on && Math.sin(t * 0.8) > -0.2;
      streaks.forEach((s_) => { s_.visible = on; s_.position.y -= 0.12; if (s_.position.y < 0) s_.position.y = 5; });
    },
  };
};

const caveOut: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x1a2438, 0.7), glbModel('caves/exit.glb', { gain: 2.0 }));
  const torch = new THREE.PointLight(0xb8c8e8, 0.7, 7); torch.position.set(0, 1.5, 0.5); root.add(torch);
  return {
    root, bg: 0x24385a, fog: [0x24385a, 0.025],
    cam: { pos: [0, 1.5, 0.3], look: [0, 1.4, -12], fov: 62, yaw: 0.7, pitch: 0.3 },
    hot: { trail: [0, 0.05, -3, 1.3], out: [0, 1.5, -13, 2.4] },
  };
};

const flee: WorldBuilder = () => {
  const root = new THREE.Group();
  night(root, 0x3a4c70, 1.0);
  root.add(glbModel('trail/trail.glb', { gain: 2.6 }));
  root.add(box(2.4, 0.5, 0.45, lam(photoTex('Bark001', [3, 1])), 4.0, 0.25, -6));   // the log
  for (const [x, z, ry] of [[0.2, -1.2, 0.2], [-0.5, -2.6, -0.3], [0.5, -4.4, 0.1]]) root.add(decal(0.9, 0.9, clawPrint, x, 0.03, z, ry));
  const torch = new THREE.PointLight(0xb8c8e8, 0.8, 10); torch.position.set(0, 2, 1); root.add(torch);
  return { root, lift: 0.9, bg: 0x1e3048, fog: [0x1e3048, 0.032], torch: true, cam: { pos: [0, 1.6, 0], look: [0, 1.0, -8], fov: 62, yaw: 0.8, pitch: 0.3 }, hot: { run1: [-4.2, 1.0, -7, 2.2], run2: [4.0, 0.5, -6, 2.2], run: [0, 1.4, -14, 2.6] } };
};

// ───────── the lake ─────────
const shoreBase = (edge = -4): { root: THREE.Group; water: THREE.Mesh } => {
  const root = new THREE.Group();
  night(root, 0x1c2640, 0.6);
  const shore = glbModel('lake/lake.glb', { gain: 3.2, hide: (n) => n === 'water' }); shore.position.z = edge + 1.2; root.add(shore);   // the model's shoreline sits at z = -1.2
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshLambertMaterial({ color: 0x080f1a, emissive: 0x04080f }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, edge - 90); root.add(water);
  return { root, water };
};

// Dani, from the waist down. Her shadow is the wrong shape.
const daniSees: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = daniModel({ scared: true }); d.position.set(0, 0, -1.6); root.add(d);
  const sh = groundShadow('wrong', 3.4, 0.85); sh.rotation.z = 0.8; sh.position.set(Math.sin(0.8) * 1.7, 0.03, -1.6 + Math.cos(0.8) * 1.7); root.add(sh);   // lies out to her right, long arms and a wrong head
  const beam = new THREE.SpotLight(0xfff0c8, 8, 7, 0.6, 0.6, 1); beam.position.set(-0.3, 1.0, -1.6); beam.target.position.set(-0.4, 0, -0.9); root.add(beam, beam.target);
  const pool = new THREE.PointLight(0xfff0c8, 1.6, 4); pool.position.set(0, 0.6, -1.1); root.add(pool);
  return {
    root, bg: 0x16243c, fog: [0x16243c, 0.05], shadows: false, hot: {},
    cam: { pos: [0, 1.6, 1.6], look: [0.4, -0.9, -1.2], fov: 50, yaw: 0.3, pitch: 0.15 },
    update: (t) => { sh.scale.x = 1 + Math.sin(t * 0.7) * 0.04; sh.rotation.z = 0.8 + Math.sin(t * 0.45) * 0.03; d.rotation.y = Math.sin(t * 0.6) * 0.05; beam.position.x = 0.3 + Math.sin(t * 30) * 0.01; },
  };
};

// She swings the light and backs away. Only a flailing beam and her legs, then she goes down.
const daniFights: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = daniModel({ scared: true }); const fall = new THREE.Group(); fall.position.set(0, 0, -1.9); fall.add(d); root.add(fall);
  const pivot = new THREE.Group(); pivot.position.set(0.45, 1.0, -1.6); root.add(pivot);
  const fl = box(0.07, 0.07, 0.3, lam(0x9a9da4), 0, 0, 0.1); pivot.add(fl);
  const beam = new THREE.SpotLight(0xfff0c8, 9, 14, 0.3, 0.45, 1); pivot.add(beam, beam.target); beam.target.position.set(0, 0, 5);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); cone.rotation.x = -Math.PI / 2; cone.position.z = 2.5; pivot.add(cone);
  const fill = new THREE.PointLight(0x9fb4d8, 0.5, 6); fill.position.set(0, 1.5, 0); root.add(fill);
  let t0 = -1;
  return {
    root, bg: 0x16243c, fog: [0x16243c, 0.2], shadows: false, hot: {},
    cam: { pos: [0, 0.6, 0.0], look: [0, 0.0, -2.4], fov: 52, yaw: 0.25, pitch: 0.1 },
    update: (t) => {
      if (t0 < 0) t0 = t; const a = t - t0;
      pivot.rotation.set(Math.sin(a * 5.3) * 0.7 - 0.2, Math.sin(a * 3.7) * 1.3, 0); pivot.position.y = 1.0 + Math.sin(a * 11) * 0.15;
      fall.position.z = -1.9 - Math.min(a / 4, 2.6) * 0.2;                                   // backing away
      d.rotation.y = Math.sin(a * 4) * 0.2;
      const k = Math.max(0, a - 9);                                                      // then she trips
      fall.rotation.x = -Math.min(k * 1.6, 1.5);
      if (k > 0) { pivot.position.y = Math.max(0.1, 1.0 - k * 1.2); pivot.position.z = fall.position.z + 0.3 + k * 0.3; }
    },
  };
};

// After: her legs again, still. The light rolls.
const daniAfter: WorldBuilder = () => {
  const { root } = shoreBase();
  // Dani, held across our arms: laid on her back, head tipped, one arm hanging
  const dead = new THREE.Group(); dead.position.set(0.6, 0.62, -0.8); dead.rotation.y = Math.PI / 2; root.add(dead);
  const dd = daniModel({ limp: true }); dd.rotation.x = -Math.PI / 2; dd.position.z = 0.95; dead.add(dd);
  // we are on all fours over her: our arms come in from the bottom corners and plant their hands in the sand
  const fp = fpHands({ bloody: true, clip: 'idle', spread: 0.35, down: 0.5, pitch: 0.55, size: 1.25 }); root.add(fp);
  // blood: a pool she lies in, a drag toward us, spatter, and what is left of her
  const pool = (g: CanvasRenderingContext2D, w: number, h: number): void => { const r = rng(9); g.fillStyle = '#3a0606'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.46, h * 0.4, 0, 0, 6.3); g.fill(); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * w * 0.8, h / 2 + (r() - 0.5) * h * 0.7, 2 + r() * 5, 2 + r() * 4, r() * 3, 0, 6.3); g.fill(); } g.fillStyle = '#5a0a0a'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.28, h * 0.24, 0, 0, 6.3); g.fill(); };
  const smear = (g: CanvasRenderingContext2D, w: number, h: number): void => { g.fillStyle = '#4a0808'; g.fillRect(w * 0.3, 0, w * 0.4, h); g.fillStyle = '#6a0c0c'; g.fillRect(w * 0.42, 0, w * 0.12, h); };
  root.add(decal(1.7, 1.2, pool, 0.2, 0.47, -0.8, 0.2), decal(0.35, 0.9, smear, 0.4, 0.472, -0.1, 0.1), decal(0.7, 0.7, bloodSplat, 1.1, 0.472, -0.5, 0.5));

  const fl = box(0.07, 0.07, 0.3, lam(0x9a9da4), -0.9, 0.05, -1.2); fl.rotation.y = 1.0; root.add(fl);
  const beam = new THREE.SpotLight(0xfff0c8, 7, 12, 0.3, 0.5, 1); beam.position.set(-0.9, 0.1, -1.2); beam.target.position.set(-6, 0.3, -9); root.add(beam, beam.target);
  const warm = new THREE.PointLight(0xfff0c8, 1.2, 4); warm.position.set(-0.9, 0.4, -1.3); root.add(warm);
  const dl = new THREE.PointLight(0x9fb4d8, 2.4, 8); dl.position.set(0.3, 2, -1.2); root.add(dl);
  return {
    fp,
    root, lift: 0.9, bg: 0x16243c, fog: [0x16243c, 0.06], hot: {},
    cam: { live: true, pos: [0.3, 0.95, 0.1], look: [0.35, 0.55, -0.8], fov: 62, yaw: 0.3, pitch: 0.1 },
    update: (t) => {  fl.rotation.y = 1.0 + Math.sin(t * 0.4) * 0.03; beam.target.position.x = -6 + Math.sin(t * 0.4) * 0.3; },
  };
};

const lake: WorldBuilder = () => {
  const { root, water } = shoreBase(-1.2);
  // his reflection: the creature model itself, upside down under the surface, wavering. It is the first one in the whole game.
  const refl = new THREE.Group(); refl.position.set(0, 0.0, 0.75); refl.rotation.x = -(Math.PI / 2 + 0.22); root.add(refl);
  const rmats: THREE.MeshBasicMaterial[] = [];
  const mirror = glbModel('creature/creature.glb', { onLoad: (m) => {
    m.traverse((c) => {
      const me = c as THREE.Mesh; if (!me.isMesh) return;
      const old = me.material as THREE.MeshLambertMaterial;
      const mat = new THREE.MeshBasicMaterial({ map: old.map, color: new THREE.Color(0.6, 0.78, 1.05), transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide });
      me.renderOrder = 20; me.material = mat; rmats.push(mat);
    });
  } });
  refl.add(mirror); refl.visible = false;
  (water.material as THREE.MeshLambertMaterial).transparent = true; (water.material as THREE.MeshLambertMaterial).opacity = 1; (water.material as THREE.MeshLambertMaterial).depthWrite = false;
  const rip = since();
  const lookAt: [number, number, number] = [0, 0.8, -8];
  const cam = { pos: [0, 1.3, 0] as [number, number, number], look: lookAt, fov: 58, yaw: 0.6, pitch: 0.3, live: true };
  return {
    root, bg: 0x1e3048, fog: [0x1e3048, 0.016], hot: { water: [0, -0.1, -2.5, 1.4] },
    cam,
    update: (t, _dt, check) => {
      const a = rip(check({ flags: ['reflecting'] }), t);
      (water.material as THREE.MeshLambertMaterial).emissive.setRGB(0.02, 0.04, 0.09);
      refl.visible = a >= 0;
      if (a < 0) { return; }
      const fade = Math.min(1, a / 3);
      for (const m of rmats) m.opacity = 0.8 * fade;
      refl.scale.set(1 + Math.sin(t * 2.1) * 0.015, 1, 1 + Math.sin(t * 1.7) * 0.01); refl.rotation.x = -(Math.PI / 2 + 0.22) + Math.sin(t * 1.3) * 0.015;
      refl.position.x = Math.sin(t * 2.6) * 0.015;
      const aim = Math.min(1, a / 2);                       // the camera drops to look at the water
      lookAt[1] = 0.8 - 1.25 * aim; lookAt[2] = -8 + 6.85 * aim; cam.fov = 58 - 26 * aim; cam.pos[1] = 1.3 - 0.45 * aim; cam.pos[2] = -0.6 * aim;
    },
  };
};

const voidWorld: WorldBuilder = () => ({ root: new THREE.Group(), bg: 0x000000, hot: {}, cam: { pos: [0, 1.6, 0], look: [0, 1.6, -1] } });

export const worlds: Record<string, WorldBuilder> = {
  livingroom, house, car, camp: campWorld(false), camp_away: campWorld(true), trail, cave_entrance: caveEntrance, cave,
  wet_hands: wetHands, body, cave_out: caveOut, flee, dani_sees: daniSees, dani_fights: daniFights, dani_after: daniAfter, lake, void: voidWorld,
};
