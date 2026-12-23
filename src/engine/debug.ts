import type { Scene } from './types';
import type { UI } from './ui';

const SAVE_KEY = 'but-its-my-skin:save:v1';
const AUTO = 'bims-autocontinue';

/** Master control for testing: jump to any scene, skip text, auto-pick choices. Remove before a real release. */
export function mountDebug(stage: HTMLElement, ui: UI, scenes: Record<string, Scene>): void {
  const btn = document.createElement('button'); btn.id = 'dbgbtn'; btn.textContent = '⚙'; btn.title = 'Master control (`)';
  const panel = document.createElement('div'); panel.id = 'dbg'; panel.hidden = true;
  stage.append(btn, panel);
  for (const e of ['pointerdown', 'click']) { btn.addEventListener(e, (ev) => ev.stopPropagation()); panel.addEventListener(e, (ev) => ev.stopPropagation()); }

  const row = (label: string, input: HTMLElement): void => { const l = document.createElement('label'); l.append(input, ' ' + label); panel.append(l); };
  const h = document.createElement('div'); h.className = 'dbgh'; h.textContent = 'MASTER CONTROL'; panel.append(h);

  const skip = document.createElement('input'); skip.type = 'checkbox';
  skip.onchange = () => { ui.skip = skip.checked; if (skip.checked) ui.skipNow(); };
  row('Skip dialogue (auto-advance)', skip);
  const auto = document.createElement('input'); auto.type = 'checkbox';
  auto.onchange = () => { ui.autoChoose = auto.checked; };
  row('Auto-pick first choice', auto);
  const next = document.createElement('button'); next.textContent = 'Skip current line ▶'; next.onclick = () => ui.skipNow(); panel.append(next);

  const sel = document.createElement('select'); sel.size = 9;
  for (const id of Object.keys(scenes)) { const o = document.createElement('option'); o.value = id; o.textContent = id; sel.append(o); }
  try { sel.value = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}').scene ?? ''; } catch { /* ignore */ }
  const go = document.createElement('button'); go.textContent = 'Jump to scene';
  go.onclick = () => {
    if (!sel.value) return;
    let st: { scene: string; inv: string[]; flags: string[] };
    try { st = { inv: [], flags: [], ...JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') }; } catch { st = { scene: '', inv: [], flags: [] }; }
    st.scene = sel.value;
    if (!['livingroom', 'car'].includes(sel.value)) { for (const i of ['flashlight', 'map']) if (!st.inv.includes(i)) st.inv.push(i); if (!st.flags.includes('light')) st.flags.push('light'); }
    localStorage.setItem(SAVE_KEY, JSON.stringify(st)); sessionStorage.setItem(AUTO, '1'); location.reload();
  };
  panel.append(sel, go);
  const reset = document.createElement('button'); reset.textContent = 'Wipe save + restart';
  reset.onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); }; panel.append(reset);

  const toggle = (): void => { panel.hidden = !panel.hidden; };
  btn.onclick = toggle;
  window.addEventListener('keydown', (e) => { if (e.key === '`') toggle(); else if (e.key === ' ' && ui.skip === false && panel.hidden) { /* space is left to the game */ } });
}

export const takeAutoContinue = (): boolean => { const v = sessionStorage.getItem(AUTO) === '1'; sessionStorage.removeItem(AUTO); return v; };
