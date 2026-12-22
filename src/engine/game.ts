import type { Combo, Cond, Effect, Hotspot, Item, Rule, Scene, State } from './types';
import type { UI } from './ui';
import type { Sound } from './audio';

const SAVE_KEY = 'but-its-my-skin:save:v1';
const NEW_STATE = (start: string): State => ({ scene: start, inv: [], flags: [] });

export class Game {
  state: State;
  private selected: string | null = null;
  private busy = false;

  constructor(
    private ui: UI,
    private sound: Sound,
    private scenes: Record<string, Scene>,
    private items: Record<string, Item>,
    private combos: Combo[],
    private startScene: string,
  ) {
    this.state = NEW_STATE(startScene);
    ui.onHotspot = (h) => void this.tap(h);
    ui.onItem = (id) => void this.tapItem(id);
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
    if (e.give && !s.inv.includes(e.give)) { s.inv.push(e.give); this.sound.blip(); }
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
    if (e.choose) { const i = await this.ui.choose(e.choose.map((o) => o.label)); await this.apply(e.choose[i].do); }
    this.save();
    if (e.cut) await this.ui.cut(e.cut);
    if (e.end) { await this.theEnd(); return; }
    if (e.card) await this.ui.card(e.card);
    if (e.goto) await this.enter(e.goto, Boolean(e.zoom));
    if (e.then) await this.apply(e.then);
  }

  private visible(scene: Scene): Hotspot[] { return scene.hotspots.filter((h) => this.check(h.when)); }

  private refresh(): void {
    this.ui.showScene(this.scenes[this.state.scene], this.visible(this.scenes[this.state.scene]));
    this.ui.renderInventory(this.state.inv.map((i) => this.items[i]), this.selected);
  }

  private async enter(id: string, instant = false): Promise<void> {
    const first = this.ui.stage.querySelector('.prop') === null;
    if (!first && !instant) await this.ui.fade(true);
    this.state.scene = id; this.selected = null;
    const scene = this.scenes[id];
    this.refresh(); this.sound.ambience(scene.ambience);
    this.sound.tension(scene.tension ?? 0); this.sound.bats(scene.bats ?? false); this.sound.clicks(scene.clicks ?? 0);
    if (instant) this.ui.resetZoom(); else await this.ui.fade(false);
    this.save();
    await this.run(scene.onEnter);
  }

  private async tap(h: Hotspot): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (this.selected) {
        const rules = h.onUse?.[this.selected];
        this.selected = null;
        if (rules && rules.some((r) => this.check(r.when))) await this.run(rules);
        else await this.ui.say(["That won't work."]);
      } else {
        await this.run(h.onTap);
      }
    } finally { this.busy = false; this.refresh(); }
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
