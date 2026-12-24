import type { Scene } from './types';
import type { UI } from './ui';
import { MASTER } from './masterhash';

const SAVE_KEY = 'but-its-my-skin:save:v1';
const AUTO = 'bims-autocontinue';
const UNLOCK = 'bims-master';   // a deterrent for a public page, not real security: it only stops casual visitors

const hex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function derive(pw: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(MASTER.salt), iterations: MASTER.iterations }, key, 256));
}
/** Has this browser entered the master password? */
export const isUnlocked = (): boolean => MASTER.hash !== '' && localStorage.getItem(UNLOCK) === MASTER.hash;

/** Master control for testing: jump to any scene, skip text, auto-pick choices. Remove before a real release. */
export function mountDebug(stage: HTMLElement, ui: UI, scenes: Record<string, Scene>): void {
  const btn = document.createElement('button'); btn.id = 'dbgbtn';
  const panel = document.createElement('div'); panel.id = 'dbg'; panel.hidden = true;
  stage.append(btn, panel);
  for (const e of ['pointerdown', 'click', 'keydown']) { btn.addEventListener(e, (ev) => ev.stopPropagation()); panel.addEventListener(e, (ev) => ev.stopPropagation()); }

  const head = (): void => { const h = document.createElement('div'); h.className = 'dbgh'; h.textContent = 'MASTER CONTROL'; panel.append(h); };

  /** The password prompt shown to everyone who is not unlocked. */
  const buildLock = (): void => {
    panel.replaceChildren(); head();
    const pw = document.createElement('input'); pw.type = 'password'; pw.placeholder = 'password'; pw.autocomplete = 'off';
    const msg = document.createElement('div'); msg.className = 'dbgmsg';
    const ok = document.createElement('button'); ok.textContent = 'Unlock';
    let fails = 0, wait = 0;
    const attempt = async (): Promise<void> => {
      if (Date.now() < wait) return;
      if (!MASTER.hash) { msg.textContent = 'No password has been set.'; return; }
      if (!crypto.subtle) { msg.textContent = 'This page needs https (or localhost) to unlock.'; return; }
      ok.disabled = true; msg.textContent = '...';
      const got = await derive(pw.value);
      if (got === MASTER.hash) { localStorage.setItem(UNLOCK, MASTER.hash); location.reload(); return; }
      fails++; wait = Date.now() + Math.min(30000, 1500 * 2 ** (fails - 1)); pw.value = '';
      msg.textContent = 'Wrong password.'; setTimeout(() => { ok.disabled = false; }, Math.min(30000, 1500 * 2 ** (fails - 1)));
    };
    ok.onclick = () => { void attempt(); };
    pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') void attempt(); });
    panel.append(pw, ok, msg);
    btn.textContent = '🔒'; btn.title = 'Locked';
  };

  /** The real controls, only built once the password has been entered. */
  const buildControls = (): void => {
    panel.replaceChildren(); head();
    const row = (label: string, input: HTMLElement): void => { const l = document.createElement('label'); l.append(input, ' ' + label); panel.append(l); };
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
    const lock = document.createElement('button'); lock.textContent = 'Lock again';
    lock.onclick = () => { localStorage.removeItem(UNLOCK); location.reload(); }; panel.append(lock);
    btn.textContent = '⚙'; btn.title = 'Master control';
  };

  if (isUnlocked()) buildControls(); else buildLock();
  const toggle = (): void => { panel.hidden = !panel.hidden; };
  btn.onclick = toggle;
  window.addEventListener('keydown', (e) => { if (e.key === '`' && (e.target as HTMLElement | null)?.tagName !== 'INPUT') toggle(); });
}

export const takeAutoContinue = (): boolean => { const v = sessionStorage.getItem(AUTO) === '1'; sessionStorage.removeItem(AUTO); return v; };
