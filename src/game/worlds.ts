import * as THREE from 'three';
import type { Cond } from '../engine/types';
import {
  DANI, MARCUS, bloodSplat, box, campfire, clawPrint, creature, decal, eyesPair, forest, glow, ground, hands, lam,
  moon, marcusModel, noiseTex, photoTex, corpse, rocks, ferns, branches, groundShadow, frame, wallClock, bulb, bookshelf, rug, backpack, sleepingBag, cooler, signpost, bones, mushrooms, reeds, dock, rowboat, scratches, stalagmites, person, place, rng, rockTex, stars, tent, tex,
} from './kit';

/** A 3D location: what to build, where the camera stands, and where the tappable things are. */
export interface WorldDef {
  root: THREE.Object3D;
  key?: string;                                // views sharing a key glide into each other instead of fading in
  cam: { pos: [number, number, number]; look: [number, number, number]; fov?: number; yaw?: number; pitch?: number };
  bg: number;
  fog?: [number, number];                      // colour, density
  hot: Record<string, [number, number, number, number]>; // hotspot id -> x, y, z, radius
  lift?: number;                               // fill light: how much sky bounces into the dark (default 0.6)
  torch?: boolean;                             // a flashlight beam follows the pointer
  torchDim?: number;                           // beam strength before the flashlight is on (default 1.2)
  shadows?: boolean;
  speakers?: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }>;   // cut to a close-up when this character talks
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
  const wood = lam(noiseTex([86, 58, 36], 30, [6, 6], 32, 2)), wall = lam(photoTex('Wallpaper001A', [4, 2]), { color: 0xc89a70 });
  const floor = box(8, 0.1, 8, wood, 0, -0.05, 0); root.add(floor);
  root.add(box(8, 3, 0.1, wall, 0, 1.5, -3), box(0.1, 3, 8, wall, -4, 1.5, 0), box(0.1, 3, 8, wall, 4, 1.5, 0), box(8, 0.1, 8, lam(0x2a2018), 0, 3, 0));
  for (const x of [-2.6, 0, 2.6]) root.add(box(0.15, 3, 0.15, lam(0x2a1e14), x, 1.5, -2.9));
  // fireplace
  const stone = lam(rockTex([2, 2]));
  root.add(box(2, 1.6, 0.6, stone, 0, 0.8, -2.65), box(1.1, 0.9, 0.5, lam(0x050403), 0, 0.5, -2.62));
  const fire = campfire(); fire.group.position.set(0, 0.1, -2.6); fire.group.scale.setScalar(0.7); root.add(fire.group);
  // window with a quiet night and two small lights outside
  root.add(box(1.5, 1.2, 0.08, lam(0x1a1210), -2.3, 1.7, -2.93), box(1.34, 1.04, 0.1, glow(0x1a3060), -2.3, 1.7, -2.92));
  root.add(box(0.04, 1.2, 0.1, lam(0x1a1210), -2.3, 1.7, -2.9));
  // couch
  const fabric = lam(noiseTex([90, 56, 44], 22, [2, 1], 32, 4));
  root.add(box(2.6, 0.45, 0.9, fabric, 0, 0.23, -1.3), box(2.6, 0.7, 0.2, fabric, 0, 0.7, -1.7), box(0.25, 0.6, 0.9, fabric, -1.4, 0.4, -1.3), box(0.25, 0.6, 0.9, fabric, 1.4, 0.4, -1.3));
  const m = person(MARCUS, { sit: true }); m.position.set(-0.55, 0.0, -1.25); root.add(m);
  const d = person(DANI, { sit: true }); d.position.set(0.55, 0.0, -1.25); root.add(d);
  // table and pizza
  root.add(box(1.4, 0.06, 0.7, lam(0x3a2816), 0, 0.42, 0.2), box(0.5, 0.05, 0.5, lam(0xc8b090), 0.1, 0.48, 0.2));
  for (const [x, z] of [[-0.6, -0.12], [0.6, -0.12], [-0.6, 0.52], [0.6, 0.52]]) root.add(box(0.06, 0.4, 0.06, lam(0x2a1c10), x, 0.2, z));
  root.add(box(3, 0.02, 2.2, lam(0x2a3a4a), 0, 0.01, 0.4));
  // the room, lived in and a little wrong
  root.add(rug(3.4, 2.4, 0, -0.1, 0x7a3a2a, 0x3a2a1a));
  root.add(frame(0.7, 0.9, 'portrait', -1.3, 1.95, -2.93), frame(0.8, 0.6, 'landscape', 0.9, 2.05, -2.93), frame(1.0, 0.7, 'landscape', -3.93, 1.9, -0.8, Math.PI / 2), frame(0.5, 0.65, 'portrait', 3.93, 1.9, -1.8, -Math.PI / 2));
  const clk = wallClock(2.2, 2.25, -2.93); root.add(clk.group);
  const hang = bulb(0, 2.55, -0.3); root.add(hang.group);
  root.add(bookshelf(3.72, 0, -0.4, -Math.PI / 2));
  for (const [x, z] of [[-0.3, 0.1], [0.85, 0.35]]) root.add(box(0.07, 0.24, 0.07, lam(0x2a4a2a), x, 0.58, z), box(0.04, 0.06, 0.04, lam(0x2a4a2a), x, 0.73, z));   // bottles
  for (const sx of [-1, 1]) root.add(box(0.1, 1.4, 0.35, lam(0xb8742a), -2.3 + sx * 0.85, 1.7, -2.85));                                                         // curtains
  // cosy: blanket, cushions, plants, mugs, string lights, floor lamp
  root.add(box(1.3, 0.06, 0.7, lam(0x9a5a3a), 0.75, 0.5, -1.15), box(0.3, 0.3, 0.12, lam(0x4a7a6a), -1.15, 0.66, -1.55), box(0.3, 0.3, 0.12, lam(0xb8923a), 1.15, 0.66, -1.55));
  for (const [x, z, sc] of [[-3.3, -2.3, 1], [3.3, 0.9, 0.8], [-3.4, 1.6, 0.7]] as const) { root.add(box(0.3 * sc, 0.3 * sc, 0.3 * sc, lam(0x8a4a2a), x, 0.15 * sc, z)); for (let k = 0; k < 6; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 6, 5), lam(0x3a6a34)); lf.position.set(x + Math.sin(k * 1.9) * 0.18 * sc, (0.45 + k * 0.1) * sc, z + Math.cos(k * 1.9) * 0.18 * sc); lf.scale.y = 0.7; root.add(lf); } }
  root.add(box(0.2, 0.1, 0.2, lam(0xd8c0a0), -0.4, 0.5, 0.35), box(0.08, 0.09, 0.08, lam(0xc8602a), 0.35, 0.5, 0.5), box(0.08, 0.09, 0.08, lam(0x3a6aa8), 0.5, 0.5, 0.25));
  for (let k = 0; k < 14; k++) root.add(box(0.06, 0.06, 0.06, glow(k % 2 ? 0xffc870 : 0xffe8b0), -3.7 + k * 0.53, 2.7 - Math.sin(k * 0.45) * 0.12 - 0.1, -2.9));   // string lights
  root.add(box(0.05, 1.5, 0.05, lam(0x2a1c10), -3.5, 0.75, -0.6), box(0.4, 0.3, 0.4, glow(0xffd8a0), -3.5, 1.6, -0.6));
  const lampL = new THREE.PointLight(0xffd8a0, 2.2, 7, 1.5); lampL.position.set(-3.4, 1.5, -0.6); root.add(lampL);
  place(root, 'Lantern_01', { x: 0.55, y: 0.45, z: 0.2, h: 0.28 });
  place(root, 'boombox', { x: 3.1, z: -2.2, h: 0.4, ry: -0.5 });
  place(root, 'ArmChair_01', { x: -2.9, z: 1.0, h: 0.95, ry: 0.9 });
  place(root, 'Television_01', { x: 3.0, z: 1.6, h: 0.5, y: 0.0, ry: -1.2 });
  place(root, 'mantel_clock_01', { x: 3.72, y: 1.55, z: -0.4, h: 0.3, ry: -Math.PI / 2 });
  const key = new THREE.PointLight(0xffa860, 3.2, 12, 1.5); key.position.set(0, 1.1, -2.2); root.add(key);
  const soft = new THREE.PointLight(0xffc890, 1.8, 10, 1.5); soft.position.set(0, 1.8, 0.8); root.add(soft);
  return {
    root, lift: 0.9, bg: 0x1a1210, hot: {}, shadows: false,
    speakers: { MARCUS: { pos: [-0.05, 1.12, 0.5], look: [-0.55, 1.1, -1.25], fov: 30 }, DANI: { pos: [1.15, 1.12, 0.55], look: [0.55, 1.1, -1.25], fov: 30 } },
    cam: { pos: [0, 1.15, 2.2], look: [0, 0.95, -1.3], fov: 52, yaw: 0.6, pitch: 0.3 },
    update: (t) => { fire.update(t); hang.light.intensity = 16 + Math.sin(t * 1.3) * 0.6; clk.hand.rotation.z = -t * 0.9; key.intensity = 5 * (2 + Math.sin(t * 15) * 0.4); m.head.rotation.y = Math.sin(t * 0.5) * 0.12; d.head.rotation.y = Math.sin(t * 0.43 + 1) * 0.12; },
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
  // back seat, middle: a short cabin. Two heads at the edges, the dash and the windshield ahead.
  const seat = lam(0x3a4050), dark = lam(0x20232c), trim = lam(0x15171d), lining = lam(0x4a4c56);
  for (const x of [-0.5, 0.5]) root.add(box(0.5, 0.6, 0.14, seat, x, 0.65, -0.05), box(0.28, 0.2, 0.1, seat, x, 1.04, -0.05));
  const m = person(MARCUS, { sit: true }); m.position.set(-0.5, 0.12, -0.4); m.rotation.y = Math.PI; root.add(m);
  const d = person(DANI, { sit: true }); d.position.set(0.5, 0.12, -0.4); d.rotation.y = Math.PI; root.add(d);
  m.armL.rotation.x = -1.2; m.armR.rotation.x = -1.2;
  root.add(box(1.8, 0.08, 3.3, dark, 0, 0.3, 0));                                                      // floor
  root.add(box(0.3, 0.32, 1.2, dark, 0, 0.46, -0.65));                                                 // centre console between the seats
  for (const sx of [-1, 1]) {
    root.add(box(0.08, 0.75, 3.2, dark, sx * 0.9, 0.42, -0.05));                                       // door panel
    root.add(box(0.1, 0.1, 3.2, trim, sx * 0.9, 1.78, -0.05));                                         // top rail
    const ap = box(0.1, 1.0, 0.14, trim, sx * 0.86, 1.28, -1.4); ap.rotation.x = -0.35; root.add(ap);  // A pillar, raked
    root.add(box(0.1, 1.0, 0.16, trim, sx * 0.9, 1.28, 0.1));                                          // B pillar
    root.add(box(0.1, 1.0, 0.2, trim, sx * 0.9, 1.28, 1.5));                                           // C pillar
    root.add(box(0.12, 0.05, 0.4, lam(0x555a66), sx * 0.86, 0.82, 0.6));                               // door handle
    root.add(box(0.5, 0.04, 0.3, lining, sx * 0.4, 1.76, -1.15));                                      // sun visor
  }
  root.add(box(1.9, 0.06, 3.2, lining, 0, 1.84, -0.05), box(0.3, 0.04, 0.2, glow(0xd8d0b0), 0, 1.8, -0.35)); // headliner and dome light
  root.add(box(1.8, 0.1, 0.1, trim, 0, 1.78, -1.62));                                                  // top of windshield
  root.add(box(1.7, 0.55, 0.3, seat, 0, 0.62, 1.2), box(1.7, 0.18, 0.7, seat, 0, 0.42, 0.9));          // rear bench behind the camera
  root.add(box(1.8, 0.5, 0.06, dark, 0, 1.3, 1.7));                                                    // rear window frame
  root.add(box(1.8, 0.42, 0.6, dark, 0, 0.58, -1.4));                                                  // dash
  root.add(box(0.4, 0.14, 0.04, lam(0x3a3c44), -0.5, 0.9, -1.12));                                     // instrument hood
  root.add(box(0.5, 0.12, 0.2, glow(0x4a8a70), 0, 0.82, -1.08), box(0.04, 0.04, 0.04, glow(0x40a0ff), -0.7, 0.8, -1.08), box(0.04, 0.04, 0.04, glow(0xff9030), 0.7, 0.8, -1.08));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 16), dark); wheel.position.set(-0.5, 0.98, -0.95); wheel.rotation.x = -0.9; root.add(wheel);
  root.add(box(0.5, 0.14, 0.05, glow(0x020203), 0, 1.62, -1.55));                                      // the rearview mirror: dark, always
  const head = new THREE.SpotLight(0xfff0c8, 3, 40, 0.5, 0.5, 1); head.position.set(0, 0.7, -1.5); head.target.position.set(0, -0.2, -16); root.add(head, head.target);
  const dash = new THREE.PointLight(0x40a0ff, 0.5, 3); dash.position.set(0, 0.9, -1.0); root.add(dash);
  const fresh = box(0.08, 0.14, 0.01, lam(0x2a8a3a), 0.3, 1.5, -1.58); root.add(fresh);          // pine air freshener
  root.add(box(0.3, 0.1, 0.4, lam(0x6a5a3a), 0.2, 0.37, 0.3), box(0.18, 0.18, 0.18, lam(0x8a2a2a), -0.5, 0.42, 0.7), box(0.12, 0.02, 0.2, lam(0xd8d0b0), 0.5, 0.36, 0.9));   // bag, cup, trash
  const cabinL = new THREE.PointLight(0xb4c0e0, 1.4, 7); cabinL.position.set(0, 1.5, 0.2); root.add(cabinL);
  const c = creature(); c.group.visible = false; root.add(c.group);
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
  root.add(moon(30, 38, -46, 0.55), ground(120, [46, 74, 51]));
  const clear = (x: number, z: number): boolean => x * x + z * z < 36;
  root.add(forest(900, 90, (x, z) => x * x + z * z < 49 || (away && (x - 6.5) ** 2 + (z - 6) ** 2 < 55)), rocks(70, 50, clear, 4), ferns(220, 46, clear, 6), branches(36, 36, clear, 3));
  const fire = campfire(); root.add(fire.group);
  place(root, 'stone_fire_pit', { x: 0, z: 0, w: 1.7 });
  for (const [x, z, ry] of [[-1.5, 0.6, 0.6], [1.4, 0.9, -0.5], [0.3, -1.7, 1.5]]) place(root, 'tree_stump_01', { x, z, ry, h: 0.5 });
  for (const [x, z, w] of [[-7, -5, 3.6], [6.5, -6, 3], [-3.5, -9, 4], [9, 0, 3.2], [-8, 4, 3]]) place(root, 'dead_tree_trunk_02', { x, z, w, ry: x });
  place(root, 'Lantern_01', { x: -3.1, z: 0.6, h: 0.4 });
  for (const [x, z, w, ry] of [[-6.5, -3.5, 1.6, 0.3], [5.5, -4, 1.8, 1.2], [-5, 5.5, 1.4, 2], [4.5, 5.5, 1.5, 0.6], [7.5, 1.5, 1.7, 2.5]]) place(root, 'rock_07', { x, z, w, ry });
  for (const [x, z, w, ry] of [[-4.5, 3.8, 1.8, 0.5], [3.8, -5.5, 2, 2.2]]) place(root, 'rock_moss_set_01', { x, z, w, ry });
  for (const [x, z, w, ry] of [[-2.4, 4.4, 0.9, 0], [2.2, 4.2, 0.9, 2], [-3.8, 1.8, 0.8, 4], [4.6, -1.2, 0.9, 1], [-6.2, -1.5, 1, 3]]) place(root, 'fern_02', { x, z, w, ry });
  for (const [x, z, w, ry] of [[-2.2, -4.4, 1.4, 0.4], [5.2, 2.4, 1.3, 2.9], [2, -5.6, 1.5, 1.8]]) place(root, 'dry_branches_medium_01', { x, z, w, ry });
  place(root, 'wooden_bucket_01', { x: 2.4, z: 1.7, h: 0.3, ry: 1 }); place(root, 'hatchet', { x: -1.9, y: 0.5, z: 0.7, h: 0.4, ry: 0.4 }); place(root, 'metal_jerrycan_green', { x: 3.4, z: -2.7, h: 0.4, ry: 0.3 });
  root.add(backpack(0x3a5a3a, -3.2, -2.9, 0.4), backpack(0x8a3a2a, -2.6, -3.2, -0.3), sleepingBag(0x4a4a6a, -5.4, -0.2, 0.2), cooler(2.8, -2.2, 0.4), mushrooms(-5, 1.5), bones(7, 3, 6, 1.2, 4));
  root.add(signpost(-6.5, 3.2, 'CAMP 3', 0.5));
  const t = tent(0x7a7550); t.position.set(-4.2, 0, -1.4); t.rotation.y = 0.9; root.add(t);
  const m = Object.assign(marcusModel(), { head: new THREE.Group(), armL: new THREE.Group(), armR: new THREE.Group() }) as ReturnType<typeof person>; m.position.set(-1.7, 0, -1.1); m.rotation.y = 0.5; root.add(m);
  const d = person(DANI); d.position.set(1.9, 0, -0.9); d.rotation.y = -0.5; root.add(d);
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
  root.add(moon(-20, 30, -40, 0.7), ground(120, [55, 64, 51]));
  const dirt = lam(noiseTex([110, 90, 66], 20, [1, 6], 32, 12));
  const main = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16), dirt); main.rotation.x = -Math.PI / 2; main.position.set(0, 0.01, -7); root.add(main);
  for (const s of [-1, 1]) { const br = new THREE.Mesh(new THREE.PlaneGeometry(2, 22), dirt); br.rotation.set(-Math.PI / 2, 0, s * 0.62); br.position.set(s * 6.5, 0.01, -20); root.add(br); }
  const onPath = (x: number, z: number): boolean => (z > -16 && Math.abs(x) < 2) || (z <= -14 && Math.abs(Math.abs(x) - (-14 - z) * 0.65 - 1) < 2.2 && z > -45);
  const offPath = (x: number, z: number): boolean => onPath(x, z) || (Math.abs(x) < 1.6 && z > -4);
  root.add(forest(1000, 90, offPath, 17, 0x86a68c), rocks(90, 60, offPath, 9), ferns(260, 55, offPath, 12), branches(40, 44, offPath, 7));
  for (const [x, z, w] of [[-3.2, -6, 3.4], [3.4, -9, 3.6], [-3.6, -13, 3.2]]) place(root, 'dead_tree_trunk_02', { x, z, w, ry: z });
  root.add(signpost(1.6, -4.5, 'RIDGE', 0.3), mushrooms(-1.6, -3), mushrooms(1.9, -8, 5, 9), bones(-1.2, -10, 7, 1.6, 3), scratches(-2.6, 1.3, -10, Math.PI / 2), scratches(2.8, 1.6, -7.5, -Math.PI / 2));
  const torch = new THREE.PointLight(0x9fb4d8, 0.7, 12); torch.position.set(0, 2.5, 1); root.add(torch);
  return {
    root, bg: 0x16243c, fog: [0x16243c, 0.05], torch: true,
    cam: { pos: [0, 1.6, 0], look: [0, 1.3, -12], fov: 60, yaw: 0.8, pitch: 0.3 },
    hot: { left: [-6, 0.8, -20, 2.2], right: [6, 0.8, -20, 2.2] },
  };
};

// ───────── caves ─────────
const rockTube = (len: number, radius: number, seed: number): THREE.Mesh => {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.9, len, 12, 18, true);
  const r = rng(seed), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.45; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, lam(rockTex([6, 8]), { side: THREE.BackSide, flatShading: true }));
  m.rotation.x = Math.PI / 2; return m;
};
const caveFloor = (len: number, w: number, z: number): THREE.Mesh => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, len), lam(rockTex([3, 10]))); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, z); return f; };

const caveEntrance: WorldBuilder = () => {
  const root = new THREE.Group();
  night(root, 0x3a4c70, 0.9);
  root.add(moon(-15, 30, 30, 0.8), ground(100, [51, 60, 51]));
  root.add(forest(160, 60, (x, z) => (Math.abs(x) < 7 && z > -10) || z < -9, 31, 0x86a68c));
  const rock = lam(rockTex([6, 3]), { flatShading: true });
  root.add(box(18, 6, 3, rock, 0, 3, -9.5));
  place(root, 'rock_face_01', { x: -8, z: -8, w: 9, h: 6, ry: 0.2 }); place(root, 'rock_face_01', { x: 8, z: -8, w: 9, h: 6, ry: -0.2 });
  root.add(box(3.4, 4, 3.2, glow(0x000000), 0, 2, -9.2));
  const arch = box(3.8, 0.7, 3.2, rock, 0, 4.3, -9.1); root.add(arch);
  root.add(bones(2.4, -5.5, 9, 1.6, 7), mushrooms(-2, -6), scratches(-1.3, 1.5, -8.3, 0), scratches(1.4, 2.4, -8.3, 0), backpack(0x8a3a2a, -4.7, -4.4, 0.5));
  const d = person(DANI, { sit: true }); d.position.set(-3.6, 0.38, -5); d.rotation.y = 0.35; root.add(d);
  root.add(box(1.4, 0.7, 1.2, rock, -3.6, 0.35, -5.3));
  const torch = new THREE.PointLight(0x8aa0c8, 1.0, 14); torch.position.set(0, 2.2, 1); root.add(torch);
  return {
    root, bg: 0x1a2230, fog: [0x1c2638, 0.03], torch: true,
    cam: { pos: [0, 1.6, 0], look: [0, 1.5, -9], fov: 60, yaw: 0.8, pitch: 0.3 },
    hot: { dani: [-3.6, 1.2, -5, 0.8], in: [0, 1.6, -9.3, 1.8] },
    update: (t) => { d.head.rotation.y = Math.sin(t * 0.4) * 0.2; },
  };
};

const cave: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x4a7a6a, 1.1), rockTube(46, 2.6, 7), caveFloor(46, 6, -16));
  const glowL = new THREE.PointLight(0xff7a30, 3.4, 26, 1.4); glowL.position.set(0, 1.4, -17); root.add(glowL);
  root.add(box(5, 4, 0.2, glow(0xff9a50), 0, 2, -22));
  const sl = lam(rockTex([1, 1]));
  const r = rng(13);
  for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.15 + r() * 0.2, 0.7 + r() * 1.3, 5), sl); c.rotation.x = Math.PI; c.position.set((r() - 0.5) * 3.4, 2.1 + r() * 0.3, -2 - r() * 18); root.add(c); }
  root.add(decal(1.4, 1.1, bloodSplat, 0.8, 0.02, -5), stalagmites(16, [0.6, 0.9], -2, -20), bones(-0.8, -8, 10, 1.4, 5), bones(0.9, -13, 7, 1.2, 9), mushrooms(1.3, -3, 7));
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
    hot: { bats: [0, 2.2, -7, 2], blood: [0.8, 0.1, -5, 0.8], deeper: [0, 1.5, -17, 2.4] },
    update: (t) => { glowL.intensity = 5 * (3.2 + Math.sin(t * 9) * 0.3); bats.forEach((b) => { b.l.rotation.z = Math.sin(t * 16 + b.ph) * 0.9; b.rr.rotation.z = -Math.sin(t * 16 + b.ph) * 0.9; b.g.position.set(b.x + Math.sin(t * 0.7 + b.ph) * 0.8, b.y + Math.sin(t * 1.3 + b.ph) * 0.2, b.z + Math.cos(t * 0.5 + b.ph) * 0.8); }); },
  };
};

const wetHands: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x3a6a60, 1.0), caveFloor(14, 10, -2), rockTube(14, 3, 21));
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.8, 7, 5), lam(0x050505)); lump.scale.set(1.6, 0.35, 0.7); lump.position.set(-1.5, 0.15, -3.6); lump.rotation.y = 0.5; root.add(lump);
  root.add(box(0.2, 0.12, 0.45, lam(0x0a0806), -0.55, 0.08, -3.25));                     // a boot, maybe
  place(root, 'vintage_flashlight', { x: 0.7, z: -1.0, w: 0.3, ry: -0.6 });
  const h = hands({ bloody: true }); h.position.set(0, 0.25, -0.45); h.rotation.x = -0.15; root.add(h);
  const fill = new THREE.PointLight(0x7a8aa0, 1.0, 5); fill.position.set(0, 1.2, 0.3); root.add(fill);
    return {
    root, lift: 0.55, bg: 0x0a1214, fog: [0x0a1214, 0.07],
    cam: { pos: [0, 0.75, 0.6], look: [-0.3, 0.1, -2.6], fov: 62, yaw: 0.35, pitch: 0.25 },
    hot: { hands: [0, 0.2, -0.55, 0.45], light: [0.7, 0.07, -1.0, 0.25], marcus: [-1.3, 0.3, -2.8, 1.1] },
  };
};

const body: WorldBuilder = () => {
  const root = new THREE.Group();
  const amb = new THREE.AmbientLight(0x3a6a60, 1.0), hemi = new THREE.HemisphereLight(0x8aa4cc, 0x3a2a22, 0);
  root.add(amb, hemi, rockTube(16, 4.2, 33), caveFloor(16, 9, -3));
  const rain = new THREE.SpotLight(0xb8e0d4, 9, 14, 0.55, 0.7, 1); rain.position.set(0, 6, -2.2); rain.target.position.set(0, 0, -2.4); root.add(rain, rain.target);
  const streaks: THREE.Mesh[] = [];
  const rr = rng(2);
  for (let i = 0; i < 40; i++) { const s_ = box(0.01, 0.5, 0.01, glow(0x9fd0c8, { transparent: true, opacity: 0.4 }), (rr() - 0.5) * 2.2, rr() * 5, -2.4 + (rr() - 0.5) * 2.2); root.add(s_); streaks.push(s_); }
  root.add(bones(2.2, -2.2, 8, 1.2, 3), bones(-2.4, -4.5, 6, 1.4, 4), stalagmites(8, [2.0, 0.8], -1, -7), mushrooms(-2, -1.5, 6));
  // Marcus lies across the frame, head to the right, face up
  const dead = corpse(); dead.scale.setScalar(1.25); dead.rotation.y = Math.PI / 2; dead.position.set(-1.3, 0, -2.3); root.add(dead);
  const glowR = new THREE.PointLight(0xc03020, 1.6, 4); glowR.position.set(0, 0.7, -2.2); root.add(glowR);
  const eye = eyesPair(4.2, 1.2, -6.5, 0xff2a1a); root.add(eye);
  const torch = new THREE.PointLight(0xc0d0e0, 0.9, 9); torch.position.set(0, 1.4, 0.3); root.add(torch);
  let rev = 0;
  return {
    root, lift: 0.05, bg: 0x020404, fog: [0x020404, 0.05], torch: true, torchDim: 0.15,
    cam: { pos: [0.4, 1.7, -0.1], look: [0.15, 0.1, -2.3], fov: 56, yaw: 0.6, pitch: 0.3 },
    hot: { marcus: [-0.2, 0.2, -2.3, 1.4], watch: [-1.5, 0.2, -2.0, 0.35], tunnel: [4.2, 1.2, -6.5, 1.3], leave: [-3.4, 1.0, -1, 1.0] },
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
  root.add(new THREE.AmbientLight(0x1a2438, 0.7), moon(0, 20, -60, 0.9), rockTube(26, 2.8, 5), caveFloor(26, 6, -6));
  // the moonlit world beyond the mouth
  const outside = new THREE.Group(); outside.position.z = -14; root.add(outside);
  outside.add(at(ground(80, [51, 78, 60]), 0, 0, -20), forest(120, 60, (x, z) => Math.abs(x) < 3 && z > -50, 41, 0x86a68c));
  const mo = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), glow(0xe8f0ff)); mo.position.set(4, 14, -60); root.add(mo);
  // the blood trail, beginning at the player's feet
  const r = rng(8);
  for (let i = 0; i < 26; i++) { const s = decal(0.5 + r() * 0.4, 0.4, bloodSplat, (r() - 0.5) * 0.5, 0.02, 0.25 - i * 0.55, r() * 3); root.add(s); }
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
  root.add(moon(20, 30, -40, 0.8), ground(120, [51, 64, 51]));
  const dirt = lam(noiseTex([110, 90, 66], 20, [1, 8], 32, 12));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 40), dirt); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.01, -18); root.add(p);
  root.add(forest(900, 90, (x, z) => Math.abs(x) < 2.2 && z > -45, 51, 0x86a68c), rocks(60, 40, (x) => Math.abs(x) < 2.2, 21), ferns(160, 40, (x) => Math.abs(x) < 2.2, 22));
  root.add(box(2.4, 0.5, 0.45, lam(photoTex('Bark001', [3, 1])), 4.0, 0.25, -6));   // the log
  for (const [x, z, ry] of [[0.2, -1.2, 0.2], [-0.5, -2.6, -0.3], [0.5, -4.4, 0.1]]) root.add(decal(0.9, 0.9, clawPrint, x, 0.03, z, ry));
  const torch = new THREE.PointLight(0xb8c8e8, 0.8, 10); torch.position.set(0, 2, 1); root.add(torch);
  return { root, bg: 0x1e3048, fog: [0x16243c, 0.045], torch: true, cam: { pos: [0, 1.6, 0], look: [0, 1.0, -8], fov: 62, yaw: 0.8, pitch: 0.3 }, hot: { run1: [-4.2, 1.0, -7, 2.2], run2: [4.0, 0.5, -6, 2.2], run: [0, 1.4, -14, 2.6] } };
};

// ───────── the lake ─────────
const shoreBase = (edge = -4): { root: THREE.Group; water: THREE.Mesh } => {
  const root = new THREE.Group();
  night(root, 0x1c2640, 0.6);
  root.add(moon(0, 26, -60, 0.5), ground(100, [46, 69, 55], -0.05));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshLambertMaterial({ color: 0x0a1424, emissive: 0x050b16 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, edge - 30); root.add(water);
  root.add(forest(300, 90, (x, z) => (z < -5 && z > -64 && Math.abs(x) < 38) || (Math.abs(x) < 3 && z > -10), 61, 0x86a68c));
  const far = forest(180, 90, () => false, 62, 0x86a68c); far.position.z = -66; root.add(far);
  root.add(dock(2.7, -0.5, 7), rowboat(-3.6, -4.8, 0.6), reeds(-5, -4.3, 40, 6), reeds(5.5, -4.3, 36, 5, 9), mushrooms(-3, 1.5), bones(4, 1.5, 6, 1.4, 11));
  return { root, water };
};

// Dani, from the waist down. Her shadow is the wrong shape.
const daniSees: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = person(DANI, { scared: true }); d.position.set(0, 0, -1.6); root.add(d);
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
  const d = person(DANI, { scared: true }); const fall = new THREE.Group(); fall.position.set(0, 0, -1.9); fall.add(d); root.add(fall);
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
  const dead = corpse(DANI); dead.rotation.y = Math.PI; dead.scale.setScalar(1.2); dead.position.set(0.1, 0, -1.9); root.add(dead);
  const fl = box(0.07, 0.07, 0.3, lam(0x9a9da4), -0.9, 0.05, -1.2); fl.rotation.y = 1.0; root.add(fl);
  const beam = new THREE.SpotLight(0xfff0c8, 7, 12, 0.3, 0.5, 1); beam.position.set(-0.9, 0.1, -1.2); beam.target.position.set(-6, 0.3, -9); root.add(beam, beam.target);
  const warm = new THREE.PointLight(0xfff0c8, 1.2, 4); warm.position.set(-0.9, 0.4, -1.3); root.add(warm);
  const dl = new THREE.PointLight(0x9fb4d8, 0.9, 8); dl.position.set(0, 2, -1); root.add(dl);
  return {
    root, bg: 0x16243c, fog: [0x16243c, 0.12], hot: {},
    cam: { pos: [0.3, 0.85, 0.7], look: [0.1, 0.0, -2.1], fov: 54, yaw: 0.3, pitch: 0.1 },
    update: (t) => { fl.rotation.y = 1.0 + Math.sin(t * 0.4) * 0.03; beam.target.position.x = -6 + Math.sin(t * 0.4) * 0.3; },
  };
};

const lake: WorldBuilder = () => {
  const { root, water } = shoreBase(-1.2);
  // his reflection: your nine frames, laid on the water. It is the first one in the whole game.
  const frames = Array.from({ length: 9 }, (_, i) => new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}art/own/reflect/0${i}.png`, (t) => { t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), new THREE.MeshBasicMaterial({ map: frames[0], transparent: true, opacity: 0, depthWrite: false, fog: false }));
  face.rotation.x = -Math.PI / 2; face.position.set(0, 0.05, -2.4); root.add(face);
  const rip = since();
  const lookAt: [number, number, number] = [0, 0.8, -8];
  return {
    root, bg: 0x1e3048, fog: [0x1e3048, 0.016], hot: { water: [0, 0.1, -2.4, 1.8] },
    cam: { pos: [0, 1.3, 0], look: lookAt, fov: 58, yaw: 0.6, pitch: 0.3 },
    update: (t, _dt, check) => {
      const a = rip(check({ flags: ['reflecting'] }), t);
      (water.material as THREE.MeshLambertMaterial).emissive.setRGB(0.02, 0.04, 0.09);
      if (a < 0) { face.material.opacity = 0; return; }
      const k = Math.min(8, Math.floor(a / 0.45));
      (face.material as THREE.MeshBasicMaterial).map = frames[k];
      face.material.opacity = Math.min(1, a / 0.8);
      const aim = Math.min(1, a / 2);                       // the camera drops to look at the water
      lookAt[1] = 0.8 - 0.75 * aim; lookAt[2] = -8 + 5.6 * aim;
    },
  };
};

const voidWorld: WorldBuilder = () => ({ root: new THREE.Group(), bg: 0x000000, hot: {}, cam: { pos: [0, 1.6, 0], look: [0, 1.6, -1] } });

export const worlds: Record<string, WorldBuilder> = {
  livingroom, car, camp: campWorld(false), camp_away: campWorld(true), trail, cave_entrance: caveEntrance, cave,
  wet_hands: wetHands, body, cave_out: caveOut, flee, dani_sees: daniSees, dani_fights: daniFights, dani_after: daniAfter, lake, void: voidWorld,
};
