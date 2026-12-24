/** Dev-only playthrough bot (start it with ?bot=<n>). Plays like a person: reads, answers, taps each hotspot, then uses the arrows.
 *  The log lives in window.__bot.log and survives reloads in sessionStorage. Removed with debug.ts before release. */
const SAVE_KEY = 'but-its-my-skin:save:v1';
const LOG_KEY = 'bims-bot-log';

interface Bot { log: string[]; stop: boolean; ended: boolean }

export function startBot(seed: number): void {
  const prev = sessionStorage.getItem(LOG_KEY);
  const B: Bot = { log: prev ? (JSON.parse(prev) as string[]) : [], stop: false, ended: false };
  (window as unknown as { __bot: Bot }).__bot = B;
  const t0 = Number(sessionStorage.getItem('bims-bot-t0') ?? Date.now()); sessionStorage.setItem('bims-bot-t0', String(t0));
  const L = (t: string): void => { B.log.push(`${((Date.now() - t0) / 1000).toFixed(0)}s ${t}`); sessionStorage.setItem(LOG_KEY, JSON.stringify(B.log)); };
  window.addEventListener('error', (e) => L(`!! JS ERROR ${e.message}`));
  window.addEventListener('unhandledrejection', (e) => L(`!! PROMISE ${String((e.reason as Error)?.message ?? e.reason)}`));
  const st = (): { scene?: string; inv?: string[]; flags?: string[] } => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}'); } catch { return {}; } };
  let lastScene = '', lastFlags = '', lastLine = '', busyUntil = 0, pick = seed, navN = seed, sceneSince = Date.now();
  let tapped = new Set<string>(), rounds = 0;
  L(`BOT start seed=${seed}`);
  const timer = window.setInterval(() => {
    if (B.stop || B.ended) { clearInterval(timer); return; }
    const s = st(), scene = s.scene ?? '?', flags = (s.flags ?? []).join(',');
    if (scene !== lastScene) { L(`SCENE ${scene} inv=[${s.inv ?? []}]`); lastScene = scene; sceneSince = Date.now(); tapped = new Set(); rounds = 0; }
    if (flags !== lastFlags) { tapped = new Set(); rounds = 0; lastFlags = flags; L(`  flags: ${flags.slice(-150)}`); }
    const btns = [...document.querySelectorAll<HTMLButtonElement>('.screen:not(.about):not(.card) .btn')];
    if (btns.length) {
      const again = btns.find((b) => /play again/i.test(b.textContent ?? ''));
      if (again) { L('ENDED (end card reached)'); B.ended = true; return; }
      const b = btns.find((x) => /new game|begin/i.test(x.textContent ?? '')) ?? btns[0];
      L(`BTN ${b.textContent}`); b.click(); return;
    }
    const ch = [...document.querySelectorAll<HTMLButtonElement>('.choices .choice')];
    if (ch.length) {
      const nv = ch.filter((c) => !c.classList.contains('voice')), pool = nv.length ? nv : ch, c = pool[pick++ % pool.length];
      L(`  CHOICE [${ch.map((x) => x.textContent).join(' | ')}] -> ${c.textContent}`); c.click(); return;
    }
    const tb = document.getElementById('textbox');
    if (tb?.classList.contains('on')) {
      const who = tb.querySelector<HTMLElement>('.who'), body = tb.querySelector('.body')?.textContent ?? '';
      const more = tb.querySelector<HTMLElement>('.more');
      const key = (who && who.style.display !== 'none' && who.textContent ? `${who.textContent}: ` : '') + body;
      if (more?.style.visibility !== 'hidden' && lastLine !== key) { L(`  "${key}"`); lastLine = key; }
      tb.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); busyUntil = Date.now() + 900; return;
    }
    const rootOpacity = (document.getElementById('textbox')?.parentElement as HTMLElement | null)?.style.opacity;
    if (document.querySelector('.screen.card') || Date.now() < busyUntil || rootOpacity === '0') return;
    const props = [...document.querySelectorAll<HTMLElement>('.prop')];
    const fresh = props.find((p) => !tapped.has(p.textContent ?? ''));
    if (fresh) { tapped.add(fresh.textContent ?? ''); L(`  TAP ${fresh.textContent}`); fresh.click(); busyUntil = Date.now() + 1200; return; }
    if (++rounds <= 1 && props.length) { tapped = new Set(); return; }
    const navs = [...document.querySelectorAll<HTMLButtonElement>('.navbtn')];
    if (navs.length) { const n = navs[navN++ % navs.length]; L(`  NAV ${n.textContent}`); n.click(); tapped = new Set(); rounds = 0; busyUntil = Date.now() + 2500; return; }
    if (Date.now() - sceneSince > 45000) { L(`!! STUCK in ${scene}: hotspots=[${props.map((p) => p.textContent)}] flags=${flags}`); sceneSince = Date.now(); tapped = new Set(); rounds = 0; }
  }, 450);
}

export const botSeed = (): number | null => { const v = new URLSearchParams(location.search).get('bot'); return v === null ? null : Number(v) || 0; };
