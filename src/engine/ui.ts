import type { Hotspot, Item, Line, Nav, Scene } from './types';
import { Renderer } from './render3d';

const el = <T extends HTMLElement>(tag: string, cls = '', parent?: HTMLElement): T => {
  const e = document.createElement(tag) as T;
  if (cls) e.className = cls;
  parent?.appendChild(e);
  return e;
};

/** All DOM work lives here, so the game logic stays free of it. */
export class UI {
  readonly stage: HTMLElement;
  readonly renderer = new Renderer();
  private root: HTMLElement;
  private props: HTMLElement;
  private flashEl: HTMLElement;
  private caption: HTMLElement;
  skip = false; autoChoose = false;
  private textbox: HTMLElement;
  private nameTag: HTMLElement;
  private body: HTMLElement;
  private more: HTMLElement;
  private inv: HTMLElement;
  private itemHint: HTMLElement;
  private typing?: { full: string; done: () => void; timer: number; finished: boolean };
  onHotspot: (h: Hotspot) => void = () => {};
  onItem: (id: string) => void = () => {};
  onMute: () => boolean = () => false;
  onSense: (kind: 'smell' | 'listen') => void = () => {};
  onNav: (n: Nav) => void = () => {};
  private navEl!: HTMLElement;
  private exitEl!: HTMLElement;
  private propEls = new Map<string, HTMLElement>();

  constructor(stage: HTMLElement) {
    this.stage = stage;
    this.root = el('div', 'layer', stage);
    this.root.appendChild(this.renderer.canvas);
    this.props = el('div', 'layer', this.root);
    const grain = el<HTMLCanvasElement>('canvas', 'layer grain', this.root); grain.width = 160; grain.height = 90;
    const gx = grain.getContext('2d')!, gd = gx.createImageData(160, 90);
    setInterval(() => { for (let i = 0; i < gd.data.length; i += 4) { const v = Math.random() * 255; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255; } gx.putImageData(gd, 0, 0); }, 90);
    el('div', 'layer scan', this.root);
    el('div', 'layer vignette', this.root);
    this.flashEl = el('div', 'layer flash', this.root);

    this.caption = el('div', '', this.root); this.caption.id = 'caption';
    this.navEl = el('div', 'nav', this.root);
    this.exitEl = el('div', 'nav', this.root);
    this.itemHint = el('div', '', this.root); this.itemHint.id = 'itemhint';
    this.inv = el('div', '', this.root); this.inv.id = 'inv';

    const vhs = el('div', '', this.root); vhs.id = 'vhs'; vhs.innerHTML = 'PLAY &#9654;<small><i>&#9679;</i> <span id="tc">00:00:00</span></small>';
    const t0 = Date.now(); setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000), f = (v: number): string => String(v).padStart(2, '0'); const tc = vhs.querySelector('#tc'); if (tc) tc.textContent = `${f(Math.floor(n / 3600))}:${f(Math.floor(n / 60) % 60)}:${f(n % 60)}`; }, 1000);
    this.textbox = el('div', '', this.root); this.textbox.id = 'textbox';
    this.nameTag = el('div', 'who', this.textbox);
    this.body = el('div', 'body', this.textbox);
    this.more = el('span', 'more', this.textbox); this.more.textContent = '▼';
    this.textbox.addEventListener('pointerdown', () => this.advance());

    const btns = el('div', 'btns', this.root);
    const hint = el<HTMLButtonElement>('button', 'btn', btns); hint.textContent = '◉'; hint.title = 'Show interactive spots';
    hint.addEventListener('click', () => this.props.querySelectorAll('.prop').forEach((p) => {
      p.classList.remove('pulse'); void (p as HTMLElement).offsetWidth; p.classList.add('pulse');
    }));
    for (const [label, kind, tip] of [['Smell', 'smell', 'Smell'], ['Listen', 'listen', 'Listen']] as const) {
      const b = el<HTMLButtonElement>('button', 'btn sensebtn', btns); b.textContent = label; b.title = tip;
      b.addEventListener('click', () => this.onSense(kind));
    }
    const info = el<HTMLButtonElement>('button', 'btn', btns); info.textContent = 'i'; info.title = 'About this game';
    info.addEventListener('click', () => { void this.about(); });
    const mute = el<HTMLButtonElement>('button', 'btn', btns); mute.textContent = '🔊';
    mute.addEventListener('click', () => { mute.textContent = this.onMute() ? '🔇' : '🔊'; });
    const fs = el<HTMLButtonElement>('button', 'btn', btns); fs.textContent = '⛶';
    fs.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.().catch(() => {});
    });

    // the flashlight follows the finger or cursor
    const point = (e: PointerEvent): void => {
      const r = stage.getBoundingClientRect();
      this.renderer.setPointer((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    stage.addEventListener('pointermove', point);
    stage.addEventListener('pointerdown', point);

    let idle = 0;
    stage.addEventListener('pointerdown', () => { idle = 0; });
    setInterval(() => { idle += 1; if (idle === 18 && !this.textbox.classList.contains('on')) { this.props.querySelectorAll('.prop').forEach((p) => { p.classList.remove('pulse'); void (p as HTMLElement).offsetWidth; p.classList.add('pulse'); }); idle = 0; } }, 1000);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.renderer.onFrame = (r) => {
      for (const [id, el_] of this.propEls) { const q = r[id]; if (q) el_.style.cssText = `left:${q[0]}%;top:${q[1]}%;width:${q[2]}%;height:${q[3]}%`; }
    };
    this.renderer.start();
  }

  /** Keep a 16:9 play area that fits any screen; --u is 1% of its width. */
  private resize(): void {
    const w = Math.min(window.innerWidth, (window.innerHeight * 16) / 9);
    this.stage.style.width = `${w}px`;
    this.stage.style.height = `${(w * 9) / 16}px`;
    this.stage.style.setProperty('--u', `${w / 100}px`);
  }

  /** Edge arrows: turn or walk to a neighbouring view. */
  showNav(navs: Nav[]): void {
    this.navEl.replaceChildren();
    const glyph = { left: '◀', right: '▶', forward: '▲', back: '▼' };
    for (const n of navs) {
      const b = el<HTMLButtonElement>('button', `navbtn ${n.dir}`, this.navEl);
      b.textContent = `${glyph[n.dir]} ${n.label}`; b.title = n.label;
      b.addEventListener('click', () => this.onNav(n));
    }
  }

  /** A smell or sound takes over for a moment: the edges close in and tint. */
  sensePulse(kind: 'smell' | 'listen'): void {
    const o = el('div', `layer sense ${kind}`, this.root);
    setTimeout(() => o.remove(), 1500);
  }

  /** Turning the head: the view slides away and the next one slides in. */
  async turn(dir: 'left' | 'right'): Promise<void> {
    const sign = dir === 'left' ? 1 : -1;
    this.root.style.transition = 'transform .28s ease-in, opacity .28s'; this.root.style.transform = `translateX(${sign * 14}%)`; this.root.style.opacity = '0';
    await new Promise((r) => setTimeout(r, 300));
    this.root.style.transition = 'none'; this.root.style.transform = `translateX(${-sign * 14}%)`;
    void this.root.offsetWidth;
  }

  async turnIn(): Promise<void> {
    this.root.style.transition = 'transform .3s ease-out, opacity .3s'; this.root.style.transform = 'none'; this.root.style.opacity = '1';
    await new Promise((r) => setTimeout(r, 320));
  }

  showScene(scene: Scene, visible: Hotspot[]): void {
    this.renderer.setScene(scene);
    this.props.replaceChildren(); this.propEls.clear();
    for (const h of visible) {
      const p = el('div', 'prop', this.props); this.propEls.set(h.id, p);
      const [x, y, w, hh] = h.rect;
      p.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${hh}%`;
      p.textContent = h.label;
      p.addEventListener('pointerenter', () => { this.caption.textContent = h.label; this.caption.classList.add('on'); });
      p.addEventListener('pointerleave', () => this.caption.classList.remove('on'));
      p.addEventListener('click', () => { this.caption.classList.remove('on'); this.onHotspot(h); });
    }
  }

  /** The way on: glowing buttons at the bottom left. `ready` (everything else here has been tried) makes them pulse harder. */
  showExits(exits: Hotspot[], ready: boolean): void {
    this.exitEl.replaceChildren();
    for (const h of exits) {
      const b = el<HTMLButtonElement>('button', `navbtn exit${ready ? ' ready' : ''}`, this.exitEl);
      b.textContent = `\u25C0 ${h.exitLabel ?? h.label}`; b.title = h.label;
      b.addEventListener('click', () => { this.caption.classList.remove('on'); this.onHotspot(h); });
    }
  }

  renderInventory(items: Item[], selected: string | null): void {
    this.inv.replaceChildren();
    for (const it of items) {
      const s = el('div', `slot${it.id === selected ? ' sel' : ''}`, this.inv);
      s.textContent = it.icon; s.title = it.name;
      s.addEventListener('click', () => this.onItem(it.id));
    }
    const sel = items.find((i) => i.id === selected);
    this.itemHint.textContent = sel ? `${sel.name} — ${sel.desc}` : '';
  }

  /** Dialogue box along the bottom. Tap once to finish a line, again to continue. */
  async say(lines: Line[]): Promise<void> {
    this.textbox.classList.add('on');
    for (const line of lines) {
      const rawWho = typeof line === 'string' ? '' : line.who;
      const thought = rawWho === '*', other = rawWho === '!', who = thought || other ? '' : rawWho;
      const full = typeof line === 'string' ? line : line.text;
      this.renderer.speak(who ? who : null);
      this.nameTag.textContent = who;
      this.nameTag.style.display = who ? 'block' : 'none';
      this.textbox.classList.toggle('speech', Boolean(who));
      this.textbox.classList.toggle('thought', thought);
      this.textbox.classList.toggle('other', other);
      await new Promise<void>((done) => {
        this.body.textContent = ''; this.more.style.visibility = 'hidden';
        let i = 0;
        this.typing = {
          full, done, finished: false,
          timer: window.setInterval(() => {
            this.body.textContent = full.slice(0, ++i);
            if (i >= full.length) this.finishTyping();
          }, 28),
        };
      });
    }
    this.renderer.speak(null);
    this.textbox.classList.remove('on', 'thought', 'other');
  }

  /** The player picks one of several replies. Resolves with the index. */
  choose(labels: string[], voices: boolean[] = []): Promise<number> {
    return new Promise((resolve) => {
      const box = el('div', 'choices', this.root);
      if (this.autoChoose) window.setTimeout(() => { const i = Math.max(0, labels.findIndex((_, k) => !voices[k])); box.remove(); resolve(i); }, 250);
      labels.forEach((label, i) => {
        const b = el<HTMLButtonElement>('button', voices[i] ? 'choice voice' : 'choice', box); b.textContent = label;
        b.addEventListener('click', () => { box.remove(); resolve(i); });
      });
    });
  }

  /** Hard cut to black: no fade. The next scene change fades back in. */
  async cut(ms: number): Promise<void> {
    this.root.style.transition = 'none'; this.root.style.opacity = '0';
    await new Promise((r) => setTimeout(r, ms));
  }

  private finishTyping(): void {
    const t = this.typing; if (!t) return;
    clearInterval(t.timer); t.finished = true;
    this.body.textContent = t.full; this.more.style.visibility = 'visible';
    if (this.skip) window.setTimeout(() => this.advance(), 70);
  }

  /** Master control: finish the typing line, or move to the next one. */
  skipNow(): void { this.advance(); }

  private advance(): void {
    const t = this.typing; if (!t) return;
    if (!t.finished) { this.finishTyping(); return; }
    this.typing = undefined; t.done();
  }

  /** Jump-scare zoom: rush toward a point. The caller then switches scene instantly. */
  async zoom(x: number, y: number): Promise<void> {
    this.root.style.transformOrigin = `${x}% ${y}%`;
    this.root.style.transition = 'transform .45s cubic-bezier(.85,0,1,.5)';
    this.root.style.transform = 'scale(3.4)';
    await new Promise((r) => setTimeout(r, 470));
  }

  resetZoom(): void {
    this.root.style.transition = 'none'; this.root.style.transform = 'none';
    this.flashEl.classList.remove('on'); void this.flashEl.offsetWidth; this.flashEl.classList.add('on');
  }

  scare(): void {
    this.root.classList.remove('shake'); this.flashEl.classList.remove('on');
    void this.root.offsetWidth;
    this.root.classList.add('shake'); this.flashEl.classList.add('on'); this.renderer.kick();
  }

  async fade(out: boolean): Promise<void> {
    this.root.style.transition = 'opacity .5s'; this.root.style.opacity = out ? '0' : '1';
    await new Promise((r) => setTimeout(r, 520));
  }

  /** A black title card for time jumps: fades the scene out, shows the text, then waits for the next scene to fade in. */
  async card(text: string): Promise<void> {
    await this.fade(true);
    const c = el('div', 'screen card', this.stage);
    el('p', '', c).textContent = text;
    await new Promise((r) => setTimeout(r, 2600));
    c.remove();
  }

  /** Full-screen card (title, end). Resolves with the label of the button pressed. */
  /** Who made this, and why. */
  about(): Promise<void> {
    return new Promise((resolve) => {
      const s = el('div', 'screen about', this.stage);
      el('h1', '', s).textContent = 'About';
      el('p', '', s).textContent = 'But its my skin... was made by Faisal Mohammed.';
      el('p', '', s).textContent = 'It is based on my anxiety.';
      const a = el<HTMLAnchorElement>('a', 'link', s); a.href = 'https://faisalmohammed.dev'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'faisalmohammed.dev';
      el('p', 'small', s).textContent = 'Inspired by horror games like Mouthwashing and the games of Puppet Combo and Chilla\u2019s Art.';
      el('p', 'small', s).textContent = 'Made with TypeScript and three.js. Character models from Quaternius and props from Poly Haven (both CC0). Sound is generated live in your browser.';
      const b = el<HTMLButtonElement>('button', 'btn', s); b.textContent = 'Close';
      b.addEventListener('click', () => { s.remove(); resolve(); });
    });
  }

  screen(title: string, body: string, buttons: string[]): Promise<string> {
    return new Promise((resolve) => {
      const s = el('div', 'screen', this.stage);
      el('h1', '', s).textContent = title;
      if (body) el('p', '', s).textContent = body;
      for (const b of buttons) {
        const btn = el<HTMLButtonElement>('button', 'btn', s); btn.textContent = b;
        btn.addEventListener('click', () => { s.remove(); resolve(b); });
      }
    });
  }
}
