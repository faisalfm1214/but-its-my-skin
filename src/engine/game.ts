import type { Combo, Cond, Effect, Hotspot, Item, Nav, Rule, Scene, State } from './types';
import type { UI } from './ui';
import type { Sound } from './audio';

const SAVE_KEY = 'but-its-my-skin:save:v1';
const NEW_STATE = (start: string): State => ({ scene: start, inv: [], flags: [] });

export class Game {
  state: State;
  private selected: string | null = null;
  private busy = false;
  private tappedIds = new Set<string>();
  private timerId = 0;

  constructor(
    private ui: UI,
    private sound: Sound,
    private scenes: Record<string, Scene>,
    _items: Record<string, Item>,
    private combos: Combo[],
    private startScene: string,
  ) {
    this.state = NEW_STATE(startScene);
    ui.onHotspot = (h) => void this.tap(h);
    ui.onItem = (id) => void this.tapItem(id);
    ui.onSense = (k) => void this.sense(k);
    ui.onNav = (n) => void this.navigate(n);
    ui.renderer.check = (c) => this.check(c);
    ui.renderer.flashOn = () => this.state.flags.includes('light');
  }

  static hasSave(): boolean { return localStorage.getItem(SAVE_KEY) !== null; }

  async start(loadSave: boolean): Promise<void> {
    this.state = NEW_STATE(this.startScene);
    if (loadSave) {
      try { this.state = { ...this.state, ...JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') }; } catch { /* corrupt save: start fresh */ }
    } else {
      localStorage.removeItem(SAVE_KEY);
    }
    await this.enter(this.state.scene);
  }

  private save(): void { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); }

  private check(c?: Cond): boolean {
    if (!c) return true;
    const { inv, flags } = this.state;
    return (c.has ?? []).every((i) => inv.includes(i))
      && (c.notHas ?? []).every((i) => !inv.includes(i))
      && (c.flags ?? []).every((f) => flags.includes(f))
      && (c.notFlags ?? []).every((f) => !flags.includes(f));
  }

  private async run(rules: Rule[] | undefined): Promise<void> {
    const rule = rules?.find((r) => this.check(r.when));
    if (rule) await this.apply(rule.do);
  }

  private async apply(e: Effect): Promise<void> {
    const s = this.state;
    if (e.reset) { s.inv = []; s.flags = []; this.selected = null; }
    for (const f of e.set ?? []) if (!s.flags.includes(f)) s.flags.push(f);
    if (e.clear) s.flags = s.flags.filter((f) => !e.clear!.includes(f));
    if (e.take) s.inv = s.inv.filter((i) => !e.take!.includes(i));
    if (e.give && !s.inv.includes(e.give)) { s.inv.push(e.give); }
    if (e.flash) {
      const [flag, ms] = e.flash;
      if (!s.flags.includes(flag)) s.flags.push(flag);
      setTimeout(() => { s.flags = s.flags.filter((f) => f !== flag); this.refresh(); }, ms);
    }
    this.refresh();
    if (e.tension !== undefined) this.sound.tension(e.tension);
    if (e.bats !== undefined) this.sound.bats(e.bats);
    if (e.sfx === 'shriek') this.sound.shriek();
    if (e.sfx === 'ring') this.sound.ring();
    if (e.sfx === 'static') this.sound.static();
    if (e.sfx === 'brake') this.sound.brake();
    if (e.sfx === 'cry') this.sound.cry();
    if (e.clicks !== undefined) this.sound.clicks(e.clicks);
    if (e.scare) { this.sound.stinger(); this.ui.scare(); }
    if (e.zoom) { this.sound.stinger(); await this.ui.zoom(...e.zoom); }
    if (e.wait) await new Promise((r) => setTimeout(r, e.wait));
    if (e.text) await this.ui.say(Array.isArray(e.text) ? e.text : [e.text]);
    if (e.choose) {
      const opts = e.choose.filter((o) => this.check(o.when));
      const i = await this.ui.choose(opts.map((o) => o.label), opts.map((o) => Boolean(o.voice)));
      await this.apply(opts[i].do);
    }
    this.save();
    if (e.cut) await this.ui.cut(e.cut);
    if (e.end) { await this.theEnd(); return; }
    if (e.card) await this.ui.card(e.card);
    if (e.goto) await this.enter(e.goto, Boolean(e.zoom));
    if (e.then) await this.apply(e.then);
  }

  /** Use the nose or the ears. Each use leaks a little more of the other voice. */
  private async sense(kind: 'smell' | 'listen'): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const f = this.state.flags, n = f.filter((x) => x.startsWith('sense#')).length + 1;
      f.push(`sense#${n}`);
      if (n >= 3 && !f.includes('voice')) f.push('voice');
      if (n >= 6 && !f.includes('voice2')) f.push('voice2');
      this.sound.sense(kind); this.ui.sensePulse(kind);
      await new Promise((r) => setTimeout(r, 500));
      const rules = this.scenes[this.state.scene][kind];
      if (rules && rules.some((r) => this.check(r.when))) await this.run(rules);
      else await this.ui.say([{ who: '*', text: kind === 'smell' ? 'Nothing. Only the air.' : 'Nothing. Only the quiet.' }]);
    } finally { this.busy = false; this.refresh(); }
  }

  private async navigate(n: Nav): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (n.dir === 'left' || n.dir === 'right') {
        await this.ui.turn(n.dir);
        await this.enter(n.to, true, true);
        await this.ui.turnIn();
      } else {
        this.sound.steps(4);
        await this.enter(n.to);
      }
    } finally { this.busy = false; this.refresh(); }
  }

  private visible(scene: Scene): Hotspot[] { return scene.hotspots.filter((h) => this.check(h.when)); }

  private refresh(): void {
    this.ui.showScene(this.scenes[this.state.scene], this.visible(this.scenes[this.state.scene]));
    this.ui.showNav((this.scenes[this.state.scene].nav ?? []).filter((n) => this.check(n.when)));
    const vis = this.visible(this.scenes[this.state.scene]);
    const isExit = (h: Hotspot): boolean => h.exit === true || (typeof h.exit === 'object' && this.check(h.exit));
    const rest = vis.filter((h) => !isExit(h));
    this.ui.showExits(vis.filter(isExit), rest.every((h) => this.tappedIds.has(h.id)));
    this.ui.renderInventory([], null);   // no visible inventory: items are handed over silently when the story needs them
  }

  private async enter(id: string, instant = false, quiet = false): Promise<void> {
    clearTimeout(this.timerId);
    const first = this.ui.stage.querySelector('.prop') === null;
    if (!first && !instant) await this.ui.fade(true);
    this.state.scene = id; this.selected = null; this.tappedIds.clear();
    const scene = this.scenes[id];
    this.refresh(); this.sound.ambience(scene.ambience);
    this.sound.tension(scene.tension ?? 0); this.sound.bats(scene.bats ?? false); this.sound.clicks(scene.clicks ?? 0);
    if (quiet) { /* the caller animates the turn */ } else if (instant) this.ui.resetZoom(); else await this.ui.fade(false);
    this.save();
    // scene intro text must not overlap a tap: two say() calls at once wedge the dialogue box
    const wasBusy = this.busy; this.busy = true;
    try { await this.run(scene.onEnter); } finally { this.busy = wasBusy; this.refresh(); }
    this.armTimer();
  }

  /** Pressure: some scenes punish standing still. */
  private armTimer(): void {
    clearTimeout(this.timerId);
    const sc = this.scenes[this.state.scene], tm = sc.timer; if (!tm) return;
    this.timerId = window.setTimeout(async () => {
      if (this.busy || this.scenes[this.state.scene] !== sc) { this.armTimer(); return; }
      this.busy = true;
      try { await this.apply(tm.fail); } finally { this.busy = false; this.refresh(); this.armTimer(); }
    }, tm.ms);
  }

  private async tap(h: Hotspot): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.tappedIds.add(h.id);
    try {
      if (this.selected) {
        const rules = h.onUse?.[this.selected];
        this.selected = null;
        if (rules && rules.some((r) => this.check(r.when))) await this.run(rules);
        else await this.ui.say(["That won't work."]);
      } else {
        await this.run(h.onTap);
      }
    } finally { this.busy = false; this.refresh(); this.armTimer(); }
  }

  private async tapItem(id: string): Promise<void> {
    if (this.busy) return;
    if (this.selected === id) this.selected = null;
    else if (this.selected) {
      const a = this.selected, b = id; this.selected = null;
      const combo = this.combos.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
      this.busy = true;
      try { await (combo ? this.apply(combo.do) : this.ui.say(["They don't go together."])); }
      finally { this.busy = false; }
    } else this.selected = id;
    this.refresh();
  }

  private async theEnd(): Promise<void> {
    await this.ui.cut(3000);   // silence in the dark. Nothing explains what you saw.
    await this.ui.screen('But its my skin...', '', ['Play again']);
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }
}
