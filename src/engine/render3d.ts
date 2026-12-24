import * as THREE from 'three';
import type { Cond, Scene } from './types';
import { worlds, type WorldDef } from '../game/worlds';
import { disposeTree, ps1Tree, syncs } from '../game/kit';

const BRIGHT = new URLSearchParams(location.search).has('bright');
const RES: [number, number] = [512, 288];   // soft and a little blurry, like a console upscaled   // chunky on purpose: scaled up with nearest-neighbour

/** Percent rects (x, y, w, h) of each hotspot, projected from 3D each frame. */
export type HotRects = Record<string, [number, number, number, number]>;

/** Draws the current location as a small 3D world and lights it. Same surface as the old 2D renderer. */
export class Renderer {
  readonly canvas = document.createElement('canvas');
  private gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
  private three = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 160);
  private torch = new THREE.SpotLight(0xdfe8ff, 0, 30, 0.34, 0.55, 1);
  private world?: WorldDef;
  private sceneId = '';
  private ptr = { x: 0.5, y: 0.5 };
  private clock = new THREE.Clock();
  private glide?: { from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number };
  private sameKey = false;
  private lastPos?: THREE.Vector3;
  private ray = new THREE.Raycaster();
  private rt = new THREE.WebGLRenderTarget(RES[0], RES[1], { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private postScene = new THREE.Scene();
  private postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private glitch = 0;
  private focus: { pos: [number, number, number]; look: [number, number, number]; fov?: number } | null = null;
  private focused = false;
  private postMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: this.rt.texture }, time: { value: 0 }, res: { value: new THREE.Vector2(RES[0], RES[1]) }, glitch: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // dither + colour crush + VHS wobble and bleed: the cheap, crunchy console look
    fragmentShader: `
      uniform sampler2D tex; uniform float time; uniform vec2 res; uniform float glitch; varying vec2 vUv;
      float hash(float n){ return fract(sin(n) * 43758.5453); }
      float b2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
      void main(){
        vec2 uv = vUv;
        float line = floor(uv.y * res.y), tick = floor(time * 18.0);
        float band = fract(time * 0.09), d = abs(uv.y - band);
        float wob = d < 0.035 ? sin(uv.y * 500.0 + time * 40.0) * 0.006 * (1.0 - d / 0.035) : 0.0;
        float jit = step(0.86, hash(line * 1.7 + tick)) * (hash(line + tick) - 0.5) * (0.004 + glitch * 0.09);
        uv.x += wob + jit;
        float ca = 0.0012 + glitch * 0.012 + (d < 0.035 ? 0.003 : 0.0);
        vec3 col = vec3(texture2D(tex, uv + vec2(ca, 0.0)).r, texture2D(tex, uv).g, texture2D(tex, uv - vec2(ca, 0.0)).b);
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(l), col, 0.95);
        col = (col - 0.5) * 1.03 + 0.5;
        col = col * 1.12 + vec3(0.012, 0.016, 0.03);                             // lift the blacks, cold
        col += vec3(-0.006, 0.0, 0.01) * (1.0 - l);                              // cold shadows
        float lv = 32.0;
        col += (b4(vUv * res) - 0.5) / lv * 0.9;                                // ordered dither
        col = floor(col * lv + 0.5) / lv;
        col *= 0.985 + 0.015 * sin(time * 55.0);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  check: (c?: Cond) => boolean = () => true;
  flashOn: () => boolean = () => false;
  onFrame: (r: HotRects) => void = () => {};

  constructor() {
    this.canvas.className = 'layer scene';
    this.gl.setPixelRatio(1);
    this.gl.setSize(RES[0], RES[1], false);
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.three.add(this.torch, this.torch.target);
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));
  }

  /** Cut to a close-up of whoever is talking, if this location has one for them. */
  speak(who: string | null): void { this.focus = (who && this.world?.speakers?.[who]) || null; }

  /** A burst of VHS tearing: call on a scare. */
  kick(): void { this.glitch = 1; }

  setScene(s: Scene): void {
    if (s.id === this.sceneId) return;
    this.sceneId = s.id;
    const prevKey = this.world?.key;
    if (this.world) { this.lastPos = this.cam.position.clone(); this.three.remove(this.world.root); disposeTree(this.world.root); }
    syncs.clear();
    const w = (worlds[s.id] ?? worlds.void)();
    this.world = w;
    this.sameKey = Boolean(prevKey && w.key === prevKey);
    this.three.add(w.root);
    this.three.background = new THREE.Color(w.bg);
    this.three.fog = w.fog ? new THREE.FogExp2(w.fog[0], w.fog[1]) : null;
    if (BRIGHT) { this.three.fog = null; w.root.add(new THREE.AmbientLight(0xffffff, 1.4)); }
    // Three's light units are physical: lift ours into a range that reads on a small dark scene
    w.root.traverse((o) => {
      const l = o as THREE.Light;
      if (!l.isLight) return;
      if ((l as THREE.AmbientLight).isAmbientLight) l.intensity *= 2.4;
      else if ((l as THREE.PointLight).isPointLight || (l as THREE.SpotLight).isSpotLight) { (l as THREE.PointLight).decay = 1; l.userData.base = l.intensity; l.intensity *= 5; }
      else if ((l as THREE.DirectionalLight).isDirectionalLight) l.intensity *= 2;
    });
    ps1Tree(w.root);
    const fill = new THREE.HemisphereLight(0x8aa4cc, 0x3a2a22, w.lift ?? 0.6); w.root.add(fill);
    this.cam.fov = w.cam.fov ?? 60;
    // Myst-style: you do not cut to the next view, you walk into it
    const to = new THREE.Vector3(...w.cam.pos), look = new THREE.Vector3(...w.cam.look);
    const dir = look.clone().sub(to).setY(0).normalize();
    const from = this.sameKey && this.lastPos ? this.lastPos.clone() : to.clone().addScaledVector(dir, -3.2);
    this.glide = { from, to, t0: this.clock.elapsedTime, dur: this.sameKey ? 1.6 : 1.3 };
    this.cam.position.copy(from);
    this.cam.lookAt(look);
    this.cam.updateProjectionMatrix();
    this.gl.shadowMap.needsUpdate = true;
    w.root.traverse((o) => { const l = o as THREE.Light; if (l.isLight && (l as THREE.DirectionalLight).castShadow) this.gl.shadowMap.enabled = true; });
  }

  /** Pointer in stage-relative 0..1 coordinates: the flashlight beam follows it. */
  setPointer(nx: number, ny: number): void { this.ptr = { x: nx, y: ny }; }

  start(): void {
    this.clock.start();
    const loop = (): void => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  private draw(): void {
    const w = this.world; if (!w) return;
    const dt = Math.min(0.1, this.clock.getDelta()), t = this.clock.elapsedTime;
    w.update?.(t, dt, (c) => this.check(c));
    for (const f of syncs) f(dt);
    if (this.glide) {
      const k = Math.min(1, (t - this.glide.t0) / this.glide.dur), e = 1 - Math.pow(1 - k, 3);
      this.cam.position.lerpVectors(this.glide.from, this.glide.to, e);
      if (k >= 1) this.glide = undefined;
    }
    if (this.focus) {
      this.cam.position.set(...this.focus.pos); this.cam.lookAt(...this.focus.look);
      if (this.cam.fov !== (this.focus.fov ?? 40)) { this.cam.fov = this.focus.fov ?? 40; this.cam.updateProjectionMatrix(); }
      this.focused = true;
    } else {
      if (this.focused) { this.focused = false; this.cam.fov = w.cam.fov ?? 60; this.cam.updateProjectionMatrix(); this.cam.position.set(...w.cam.pos); }
      if (w.cam.live && !this.glide) { this.cam.position.set(...w.cam.pos); if (this.cam.fov !== w.cam.fov) { this.cam.fov = w.cam.fov ?? 60; this.cam.updateProjectionMatrix(); } }
      this.cam.lookAt(...w.cam.look);
    }
    if (w.fp) { w.fp.position.copy(this.cam.position); w.fp.quaternion.copy(this.cam.quaternion); }
    this.cam.updateMatrixWorld();

    // flashlight: from the camera, toward whatever the pointer is over
    if (w.torch) {
      this.ray.setFromCamera(new THREE.Vector2(this.ptr.x * 2 - 1, -(this.ptr.y * 2 - 1)), this.cam);
      const on = this.flashOn();
      this.torch.position.copy(this.cam.position).add(new THREE.Vector3(0.15, -0.1, 0));
      this.torch.target.position.copy(this.ray.ray.origin).addScaledVector(this.ray.ray.direction, 9);
      this.torch.intensity = on ? 14 : (w.torchDim ?? 1.2);
      this.torch.angle = on ? 0.3 : 0.5;
    } else this.torch.intensity = 0;

    this.gl.setRenderTarget(this.rt); this.gl.render(this.three, this.cam); this.gl.setRenderTarget(null);
    this.glitch *= 0.93; this.postMat.uniforms.time.value = t; this.postMat.uniforms.glitch.value = this.glitch;
    this.gl.render(this.postScene, this.postCam);
    this.onFrame(this.project(w));
  }

  private project(w: WorldDef): HotRects {
    const out: HotRects = {};
    const right = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0);
    const v = new THREE.Vector3(), e = new THREE.Vector3();
    for (const [id, [x, y, z, r]] of Object.entries(w.hot)) {
      v.set(x, y, z).project(this.cam);
      if (v.z > 1 || v.z < -1) { out[id] = [-100, -100, 0, 0]; continue; }
      e.set(x, y, z).addScaledVector(right, r).project(this.cam);
      const cx = (v.x * 0.5 + 0.5) * 100, cy = (-v.y * 0.5 + 0.5) * 100, rr = Math.abs(e.x - v.x) * 50;
      out[id] = [cx - rr, cy - rr * 1.78, rr * 2, rr * 3.56];
    }
    return out;
  }
}
