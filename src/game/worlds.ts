import * as THREE from 'three';
import type { Cond } from '../engine/types';
import {
  DANI, MARCUS, antlers, bloodSplat, box, campfire, clawPrint, creature, decal, eyesPair, forest, glow, ground, hands, lam,
  glowSprite, moon, noiseTex, photoTex, corpse, frame, wallClock, bulb, bookshelf, rug, backpack, sleepingBag, cooler, signpost, bones, mushrooms, reeds, dock, rowboat, scratches, stalagmites, grime, person, place, rng, rockTex, stars, tent, tex,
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
  shadows?: boolean;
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
  root.add(new THREE.AmbientLight(0x2a1c30, 0.7));
  const wood = lam(noiseTex([86, 58, 36], 30, [6, 6], 32, 2)), wall = lam(photoTex('Wallpaper001A', [4, 2]), { color: 0xc89a70 });
  const floor = box(8, 0.1, 8, wood, 0, -0.05, 0); root.add(floor);
  root.add(box(8, 3, 0.1, wall, 0, 1.5, -3), box(0.1, 3, 8, wall, -4, 1.5, 0), box(0.1, 3, 8, wall, 4, 1.5, 0), box(8, 0.1, 8, lam(0x2a2018), 0, 3, 0));
  for (const x of [-2.6, 0, 2.6]) root.add(box(0.15, 3, 0.15, lam(0x2a1e14), x, 1.5, -2.9));
  // fireplace
  const stone = lam(rockTex([2, 2]));
  root.add(box(2, 1.6, 0.6, stone, 0, 0.8, -2.65), box(1.1, 0.9, 0.5, lam(0x050403), 0, 0.5, -2.62));
  const fire = campfire(); fire.group.position.set(0, 0.1, -2.6); fire.group.scale.setScalar(0.7); root.add(fire.group);
  // window with a quiet night and two small lights outside
  root.add(box(1.5, 1.2, 0.08, lam(0x1a1210), -2.3, 1.7, -2.93), box(1.34, 1.04, 0.1, glow(0x0b1a38), -2.3, 1.7, -2.92));
  root.add(box(0.04, 1.2, 0.1, lam(0x1a1210), -2.3, 1.7, -2.9));
  const eyes = eyesPair(-2.55, 1.35, -2.88); eyes.scale.setScalar(0.5); root.add(eyes);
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
  root.add(rug(3.4, 2.4, 0, -0.1), grime(1.8, 1.6, -3.0, 1.8, -2.93, 0, 3), grime(1.6, 1.4, 1.2, 2.0, -2.93, 0, 8), grime(2.4, 1.6, -3.93, 1.6, 0.5, Math.PI / 2, 5));
  root.add(frame(0.7, 0.9, 'portrait', -1.3, 1.95, -2.93), frame(0.8, 1.0, 'empty', 0.55, 2.05, -2.93, 0, 0.28), frame(1.0, 0.7, 'landscape', -3.93, 1.9, -0.8, Math.PI / 2), frame(0.5, 0.65, 'portrait', 3.93, 1.9, -1.8, -Math.PI / 2, -0.12));
  const clk = wallClock(2.2, 2.25, -2.93); root.add(clk.group);
  const hang = bulb(0, 2.55, -0.3); root.add(hang.group);
  root.add(bookshelf(3.72, 0, -0.4, -Math.PI / 2), scratches(-3.9, 1.0, 1.9, Math.PI / 2));
  for (const [x, z] of [[-0.3, 0.1], [0.85, 0.35]]) root.add(box(0.07, 0.24, 0.07, lam(0x2a4a2a), x, 0.58, z), box(0.04, 0.06, 0.04, lam(0x2a4a2a), x, 0.73, z));   // bottles
  for (const sx of [-1, 1]) root.add(box(0.1, 1.4, 0.35, lam(0x5a1a1a), -2.3 + sx * 0.85, 1.7, -2.85));                                                         // curtains
  place(root, 'Lantern_01', { x: 0.55, y: 0.45, z: 0.2, h: 0.28 });
  place(root, 'boombox', { x: 3.1, z: -2.2, h: 0.4, ry: -0.5 });
  const key = new THREE.PointLight(0xff9a50, 2.2, 10, 1.5); key.position.set(0, 1.1, -2.2); root.add(key);
  const soft = new THREE.PointLight(0xff9a50, 0.7, 9, 1.5); soft.position.set(0, 1.8, 0.8); root.add(soft);
  return {
    root, lift: 0.3, bg: 0x070508, hot: {}, shadows: false,
    cam: { pos: [0, 1.15, 2.2], look: [0, 0.95, -1.3], fov: 52, yaw: 0.6, pitch: 0.3 },
    update: (t) => { fire.update(t); hang.light.intensity = 14 + Math.sin(t * 3) * 1.5 + (Math.sin(t * 41) > 0.97 ? -8 : 0); clk.hand.rotation.z = -t * 0.9; key.intensity = 5 * (2 + Math.sin(t * 15) * 0.4); m.head.rotation.y = Math.sin(t * 0.5) * 0.12; d.head.rotation.y = Math.sin(t * 0.43 + 1) * 0.12; },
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
  // seats and the people up front, seen from behind. No walls: just a dash, thin pillars and open windows.
  const seat = lam(0x3a4050), dark = lam(0x20232c), trim = lam(0x15171d);
  for (const x of [-0.42, 0.42]) root.add(box(0.5, 0.55, 0.14, seat, x, 0.62, -0.2), box(0.26, 0.2, 0.1, seat, x, 1.0, -0.2));
  const m = person(MARCUS, { sit: true }); m.position.set(-0.42, 0.12, -0.55); m.rotation.y = Math.PI; root.add(m);
  const d = person(DANI, { sit: true }); d.position.set(0.42, 0.12, -0.55); d.rotation.y = Math.PI; root.add(d);
  m.armL.rotation.x = -1.2; m.armR.rotation.x = -1.2;
  // the cabin, seen from the back seat: door panels, window openings, pillars, headliner, rear bench
  root.add(box(1.8, 0.08, 4.8, dark, 0, 0.3, -0.2));                                                   // floor
  for (const sx of [-1, 1]) {
    root.add(box(0.08, 0.75, 4.6, dark, sx * 0.9, 0.42, -0.4));                                        // door panel under the window
    root.add(box(0.1, 0.1, 4.6, trim, sx * 0.9, 1.78, -0.4));                                          // top rail
    root.add(box(0.1, 1.0, 0.12, trim, sx * 0.9, 1.28, -2.0));                                         // A pillar
    root.add(box(0.1, 1.0, 0.14, trim, sx * 0.9, 1.28, 0.15));                                         // B pillar
    root.add(box(0.1, 1.0, 0.2, trim, sx * 0.9, 1.28, 1.7));                                           // C pillar
    root.add(box(0.12, 0.05, 0.5, lam(0x555a66), sx * 0.86, 0.82, 0.9));                               // door handle
  }
  root.add(box(1.9, 0.06, 4.1, lam(0x2a2c36), 0, 1.84, -0.1));                                                  // headliner
  root.add(box(1.8, 0.1, 0.1, trim, 0, 1.78, -2.05));                                                  // top of windshield
  root.add(box(1.7, 0.55, 0.3, seat, 0, 0.62, 1.55), box(1.7, 0.18, 0.7, seat, 0, 0.42, 1.2));          // rear bench behind the camera
  root.add(box(1.8, 0.5, 0.06, dark, 0, 1.3, 1.85));                                                   // rear window frame
  root.add(box(0.08, 0.7, 0.08, lam(0x555a66), -0.42, 1.0, -0.62), box(0.08, 0.7, 0.08, lam(0x555a66), 0.42, 1.0, -0.62)); // headrest posts
  root.add(box(1.8, 0.4, 0.7, dark, 0, 0.55, -2.05));                                                  // dash
  root.add(box(0.5, 0.12, 0.2, glow(0x4a8a70), 0, 0.78, -1.72), box(0.04, 0.04, 0.04, glow(0x40a0ff), -0.7, 0.76, -1.7), box(0.04, 0.04, 0.04, glow(0xff9030), 0.7, 0.76, -1.7));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 16), dark); wheel.position.set(-0.42, 0.95, -1.5); wheel.rotation.x = -0.9; root.add(wheel);
  root.add(box(0.5, 0.14, 0.05, glow(0x020203), 0, 1.6, -2.0));                    // the rearview mirror: dark, always
  const head = new THREE.SpotLight(0xfff0c8, 3, 40, 0.5, 0.5, 1); head.position.set(0, 0.7, -1.9); head.target.position.set(0, -0.2, -16); root.add(head, head.target);
  const dash = new THREE.PointLight(0x40a0ff, 0.5, 3); dash.position.set(0, 0.9, -1.6); root.add(dash);
  const fresh = box(0.08, 0.14, 0.01, lam(0x2a8a3a), 0.3, 1.5, -2.0); root.add(fresh);          // pine air freshener
  root.add(box(0.3, 0.1, 0.4, lam(0x6a5a3a), 0.2, 0.37, 0.3), box(0.18, 0.18, 0.18, lam(0x8a2a2a), -0.5, 0.42, 0.7), box(0.12, 0.02, 0.2, lam(0xd8d0b0), 0.5, 0.36, 0.9));   // bag, cup, trash
  const cabinL = new THREE.PointLight(0xb4c0e0, 1.4, 7); cabinL.position.set(0, 1.5, 0.4); root.add(cabinL);
  const c = creature(); c.group.visible = false; root.add(c.group);
  const crossT = since();
  let speed = 11;
  return {
    root, lift: 0.8, bg: 0x3a2a40, fog: [0x3a2a40, 0.022],
    hot: { marcus: [-0.42, 1.05, -0.55, 0.32], dani: [0.42, 1.05, -0.55, 0.32], radio: [0, 0.78, -1.72, 0.22], windshield: [0, 1.0, -12, 2.2] },
    cam: { pos: [0, 1.22, 1.0], look: [0, 1.15, -9], fov: 82, yaw: 1.0, pitch: 0.3 },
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
  root.add(forest(300, 70, (x, z) => x * x + z * z < 49));
  const fire = campfire(); root.add(fire.group);
  place(root, 'stone_fire_pit', { x: 0, z: 0, w: 1.7 });
  for (const [x, z, ry] of [[-1.5, 0.6, 0.6], [1.4, 0.9, -0.5], [0.3, -1.7, 1.5]]) place(root, 'tree_stump_01', { x, z, ry, h: 0.5 });
  for (const [x, z, w] of [[-7, -5, 3.6], [6.5, -6, 3], [-3.5, -9, 4], [9, 0, 3.2], [-8, 4, 3]]) place(root, 'dead_tree_trunk_02', { x, z, w, ry: x });
  place(root, 'Lantern_01', { x: -3.1, z: 0.6, h: 0.4 });
  root.add(backpack(0x3a5a3a, -3.2, -2.9, 0.4), backpack(0x8a3a2a, -2.6, -3.2, -0.3), sleepingBag(0x4a4a6a, -5.4, -0.2, 0.2), cooler(2.8, -2.2, 0.4), mushrooms(-5, 1.5), bones(7, 3, 6, 1.2, 4));
  root.add(signpost(5.2, 1.8, 'CAMP 3', -0.4));
  const t = tent(0x7a7550); t.position.set(-4.2, 0, -1.4); t.rotation.y = 0.9; root.add(t);
  const m = person(MARCUS); m.position.set(-1.7, 0, -1.1); m.rotation.y = 0.5; root.add(m);
  const d = person(DANI); d.position.set(1.9, 0, -0.9); d.rotation.y = -0.5; root.add(d);
  const eyes = [eyesPair(-6, 1.4, -7), eyesPair(3.5, 1.1, -9), eyesPair(-9, 1.6, -2.5)];
  eyes.forEach((e) => { e.visible = away; e.scale.setScalar(2.4); root.add(e); });
  return {
    root, key: 'camp', bg: 0x1c2c48, fog: [0x1c2c48, 0.045], shadows: false,
    cam: away ? { pos: [6.5, 1.5, 4.5], look: [-1, 1.0, -2], fov: 58, yaw: 0.8, pitch: 0.3 } : { pos: [0.4, 1.55, 5.2], look: [0, 1.1, -1], fov: 58, yaw: 0.9, pitch: 0.3 },
    hot: (away ? { eyes: [-6, 1.4, -7, 1.6], back: [0, 0.4, 0, 1.6] } : { marcus: [-1.7, 1.25, -1.1, 0.5], dani: [1.9, 1.2, -0.9, 0.45], fire: [0, 0.5, 0, 0.8], tent: [-4.2, 0.8, -1.4, 1.4] }) as Record<string, [number, number, number, number]>,
    update: (tt) => { fire.update(tt); m.head.rotation.y = Math.sin(tt * 0.7) * 0.25; d.head.rotation.y = Math.sin(tt * 0.6 + 2) * 0.25; if (away) eyes.forEach((e, i) => { e.scale.y = Math.sin(tt * 0.9 + i * 2.1) > 0.93 ? 0.12 : 2.4; }); },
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
  root.add(forest(360, 80, (x, z) => onPath(x, z) || (Math.abs(x) < 1.6 && z > -4), 17, 0x86a68c));
  for (const [x, z, w] of [[-3.2, -6, 3.4], [3.4, -9, 3.6], [-3.6, -13, 3.2]]) place(root, 'dead_tree_trunk_02', { x, z, w, ry: z });
  root.add(signpost(1.6, -4.5, 'RIDGE', 0.3), mushrooms(-1.6, -3), mushrooms(1.9, -8, 5, 9), bones(-1.2, -10, 7, 1.6, 3), scratches(-2.6, 1.3, -10, Math.PI / 2), scratches(2.8, 1.6, -7.5, -Math.PI / 2));
  const torch = new THREE.PointLight(0x9fb4d8, 0.7, 12); torch.position.set(0, 2.5, 1); root.add(torch);
  return {
    root, bg: 0x1e3048, fog: [0x1e3048, 0.03], torch: true,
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
  const dead = corpse(); dead.position.set(-1.5, 0, -3.6); dead.rotation.y = 0.5; root.add(dead);
  place(root, 'vintage_flashlight', { x: 0.7, z: -1.0, w: 0.3, ry: -0.6 });
  const flb = new THREE.SpotLight(0xfff0c0, 5, 9, 0.5, 0.6, 1); flb.position.set(0.7, 0.1, -1.0); flb.target.position.set(-1, 0.1, -3); root.add(flb, flb.target);
  const h = hands({ bloody: true }); h.position.set(0, 0.25, -0.45); h.rotation.x = -0.15; root.add(h);
  const fill = new THREE.PointLight(0x7a8aa0, 1.0, 5); fill.position.set(0, 1.2, 0.3); root.add(fill);
  const red = new THREE.PointLight(0xaa2a20, 1.2, 4); red.position.set(-1.4, 0.8, -2.8); root.add(red);
  return {
    root, lift: 0.55, bg: 0x0a1214, fog: [0x0a1214, 0.07],
    cam: { pos: [0, 0.75, 0.6], look: [-0.3, 0.1, -2.6], fov: 62, yaw: 0.35, pitch: 0.25 },
    hot: { hands: [0, 0.2, -0.55, 0.45], light: [0.7, 0.07, -1.0, 0.25], marcus: [-1.3, 0.3, -2.8, 1.1] },
  };
};

const body: WorldBuilder = () => {
  const root = new THREE.Group();
  root.add(new THREE.AmbientLight(0x3a6a60, 1.0), rockTube(16, 4.2, 33), caveFloor(16, 9, -3));
  const rain = new THREE.SpotLight(0xb8e0d4, 9, 14, 0.55, 0.7, 1); rain.position.set(0, 6, -2.2); rain.target.position.set(0, 0, -2.4); root.add(rain, rain.target);
  const streaks: THREE.Mesh[] = [];
  const rr = rng(2);
  for (let i = 0; i < 40; i++) { const s_ = box(0.01, 0.5, 0.01, glow(0x9fd0c8, { transparent: true, opacity: 0.4 }), (rr() - 0.5) * 2.2, rr() * 5, -2.4 + (rr() - 0.5) * 2.2); root.add(s_); streaks.push(s_); }
  root.add(bones(2.2, -2.2, 8, 1.2, 3), bones(-2.4, -4.5, 6, 1.4, 4), stalagmites(8, [2.0, 0.8], -1, -7), mushrooms(-2, -1.5, 6));
  const dead = corpse(); dead.position.set(0, 0, -1.6); dead.rotation.y = Math.PI; root.add(dead);
  const glowR = new THREE.PointLight(0xc03020, 1.6, 4); glowR.position.set(0, 0.7, -2.6); root.add(glowR);
  const eye = eyesPair(4.2, 1.2, -6.5, 0xff2a1a);
  root.add(eye);
  const torch = new THREE.PointLight(0xc0d0e0, 0.9, 9); torch.position.set(0, 1.4, 0.3); root.add(torch);
  return {
    root, lift: 0.6, bg: 0x0a1414, fog: [0x0a1414, 0.05], torch: true,
    cam: { pos: [0.5, 1.1, -0.4], look: [0, -0.55, -3.0], fov: 62, yaw: 0.7, pitch: 0.3 },
    hot: { marcus: [0, 0.3, -3.0, 1.3], watch: [1.1, 0.1, -2.7, 0.35], tunnel: [4.2, 1.2, -6.5, 1.3], leave: [-3.4, 1.0, -1, 1.0] },
    update: (t) => { streaks.forEach((s_) => { s_.position.y -= 0.12; if (s_.position.y < 0) s_.position.y = 5; }); eye.visible = Math.sin(t * 0.8) > -0.2; },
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
  root.add(forest(340, 80, (x, z) => Math.abs(x) < 2.2 && z > -45, 51, 0x86a68c));
  for (const [x, z, ry] of [[0.2, -1.2, 0.2], [-0.5, -2.6, -0.3], [0.5, -4.4, 0.1]]) root.add(decal(0.9, 0.9, clawPrint, x, 0.03, z, ry));
  const torch = new THREE.PointLight(0xb8c8e8, 0.8, 10); torch.position.set(0, 2, 1); root.add(torch);
  return { root, bg: 0x1e3048, fog: [0x1e3048, 0.03], torch: true, cam: { pos: [0, 1.6, 0], look: [0, 1.0, -8], fov: 62, yaw: 0.8, pitch: 0.3 }, hot: { run: [0, 1.4, -14, 2.6] } };
};

// ───────── the lake ─────────
const shoreBase = (): { root: THREE.Group; water: THREE.Mesh } => {
  const root = new THREE.Group();
  night(root, 0x1c2640, 0.6);
  root.add(moon(0, 26, -60, 0.5), ground(100, [46, 69, 55], -0.05));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshLambertMaterial({ color: 0x0a1424, emissive: 0x050b16 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, -34); root.add(water);
  root.add(forest(300, 90, (x, z) => (z < -5 && z > -64 && Math.abs(x) < 38) || (Math.abs(x) < 3 && z > -10), 61, 0x86a68c));
  const far = forest(180, 90, () => false, 62, 0x86a68c); far.position.z = -66; root.add(far);
  root.add(dock(2.7, -0.5, 7), rowboat(-3.6, -4.8, 0.6), reeds(-5, -4.3, 40, 6), reeds(5.5, -4.3, 36, 5, 9), mushrooms(-3, 1.5), bones(4, 1.5, 6, 1.4, 11));
  return { root, water };
};

const daniSees: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = person(DANI, { scared: true }); d.position.set(0, 0, -3.5); d.rotation.y = 0.0; d.armL.rotation.x = Math.PI + 0.4; d.armR.rotation.x = Math.PI + 0.4; d.armL.rotation.z = 0.3; d.armR.rotation.z = -0.3; root.add(d);
  // him: a tall black shape with antlers, standing out in the dark behind her
  const fig = new THREE.Group(), blk = lam(0x020202);
  fig.add(box(0.7, 2.2, 0.4, blk, 0, 1.4, 0), box(0.4, 0.5, 0.4, blk, 0, 2.7, 0.05), box(0.14, 1.4, 0.14, blk, -0.5, 1.5, 0), box(0.14, 1.4, 0.14, blk, 0.5, 1.5, 0));
  fig.add(box(0.07, 0.06, 0.02, glow(0xff2a1a), -0.1, 2.72, 0.26), box(0.07, 0.06, 0.02, glow(0xff2a1a), 0.1, 2.72, 0.26));
  const a = antlers(2.4); a.position.set(0, 2.9, 0.05); fig.add(a);
  fig.position.set(0, 0, -9); root.add(fig);
  root.add(glowSprite('rgba(120,170,200,1)', 16, 0, 2.2, -10.5, 0.55));
  const dl = new THREE.PointLight(0x9fb4d8, 1.2, 8); dl.position.set(0, 2, -1.5); root.add(dl);
  return { root, bg: 0x1e3048, fog: [0x1e3048, 0.03], shadows: false, hot: {}, cam: { pos: [0, 1.55, 0], look: [0, 1.4, -3.5], fov: 54, yaw: 0.5, pitch: 0.25 }, update: (t) => { d.armL.rotation.x = Math.PI + 0.4 + Math.sin(t * 20) * 0.08; d.armR.rotation.x = Math.PI + 0.4 + Math.cos(t * 20) * 0.08; } };
};

const daniFights: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = person(DANI, { scared: true }); d.position.set(0, 0, -1.7); root.add(d);
  d.armL.rotation.x = Math.PI + 0.3; d.armR.rotation.x = Math.PI + 0.3;
  const fl = box(0.07, 0.07, 0.3, lam(0x9a9da4), 0, -0.55, 0); d.armR.add(fl);
  const beam = new THREE.SpotLight(0xfff0c8, 6, 12, 0.35, 0.5, 1); beam.position.set(0, 0, 0); d.armR.add(beam, beam.target); beam.target.position.set(0, 0, 4);
  const h = hands({ bloody: true, claws: true }); h.position.set(0, 1.15, -0.55); h.scale.setScalar(1.5); root.add(h);
  const dl = new THREE.PointLight(0x9fb4d8, 1.4, 8); dl.position.set(0, 2, 0); root.add(dl);
  return { root, bg: 0x1e3048, fog: [0x1e3048, 0.035], hot: {}, cam: { pos: [0, 1.5, 0], look: [0, 1.45, -1.7], fov: 56, yaw: 0.4, pitch: 0.2 }, update: (t) => { d.armR.rotation.x = Math.PI + 0.1 + Math.sin(t * 11) * 0.9; d.armR.rotation.z = Math.sin(t * 7) * 0.4; h.position.z = -0.55 - Math.max(0, Math.sin(t * 0.8)) * 0.4; } };
};

const daniAfter: WorldBuilder = () => {
  const { root } = shoreBase();
  const d = person(DANI); d.position.set(0.1, 0.18, -1.0); d.rotation.set(-Math.PI / 2, 0, 0.5); root.add(d);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), lam(0x4a0a0a)); pool.rotation.x = -Math.PI / 2; pool.position.set(0.1, 0.03, -1.0); root.add(pool);
  const h = hands({ bloody: true }); h.position.set(0, 0.35, -0.5); h.rotation.x = -0.2; root.add(h);
  const dl = new THREE.PointLight(0x9fb4d8, 1.3, 7); dl.position.set(0, 2, 0); root.add(dl);
  return { root, bg: 0x1e3048, fog: [0x1e3048, 0.04], hot: {}, cam: { pos: [0, 1.0, 0.7], look: [0, 0.2, -1.0], fov: 60, yaw: 0.5, pitch: 0.25 } };
};

const lake: WorldBuilder = () => {
  const { root, water } = shoreBase();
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
