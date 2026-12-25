// Usage: npm run dialogue
// Writes DIALOGUE.md: every scene's text, choices and conditions, read straight from the game data.
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'bims-'));
const out = join(dir, 'content.mjs');
await build({ entryPoints: [join(root, 'src/game/content.ts')], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { scenes, START_SCENE } = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

const cond = (c) => !c ? '' : [c.flags?.length && `flags: ${c.flags.join(', ')}`, c.notFlags?.length && `not: ${c.notFlags.join(', ')}`, c.has?.length && `has: ${c.has.join(', ')}`, c.notHas?.length && `lacks: ${c.notHas.join(', ')}`].filter(Boolean).join('; ');
const line = (l) => {
  if (typeof l === 'string') return `${l}`;
  if (l.who === '*') return `*(thought)* ${l.text}`;
  if (l.who === '!') return `**(other voice)** ${l.text}`;
  return `**${l.who}:** ${l.text}`;
};
const seen = new Map();   // an effect object used in several places is written out once
const fx = (e, ind = '') => {
  if (!e) return [];
  if (e.then && e.text) { if (seen.has(e)) return [`${ind}[same sequence as the one first written under: ${seen.get(e)}]`]; seen.set(e, where); }
  const o = [];
  if (e.card) o.push(`${ind}[CARD] ${e.card}`);
  if (e.sfx) o.push(`${ind}[sound: ${e.sfx}]`);
  if (e.scare) o.push(`${ind}[JUMP SCARE]`);
  if (e.text) for (const l of [e.text].flat()) o.push(`${ind}${line(l)}`);
  if (e.give) o.push(`${ind}[gets item: ${e.give}]`);
  if (e.set?.length) o.push(`${ind}[sets: ${e.set.join(', ')}]`);
  if (e.clear?.length) o.push(`${ind}[clears: ${e.clear.join(', ')}]`);
  if (e.choose) for (const c of e.choose) { o.push(`${ind}- CHOICE ${c.voice ? '(other voice) ' : ''}"${c.label}"${c.when ? ` [if ${cond(c.when)}]` : ''}`); o.push(...fx(c.do, ind + '    ')); }
  if (e.cut) o.push(`${ind}[cut to black ${e.cut} ms]`);
  if (e.goto) o.push(`${ind}[-> goes to scene: ${e.goto}]`);
  if (e.end) o.push(`${ind}[THE END]`);
  o.push(...fx(e.then, ind));
  return o;
};
let where = '';
const rules = (rs, ind) => (rs ?? []).flatMap((r, i) => { const c = cond(r.when); const body = fx(r.do, ind + '  '); return body.length ? [`${ind}${c ? `if ${c}:` : (rs.length > 1 ? 'otherwise:' : '')}`.trimEnd(), ...body].filter((x) => x.trim()) : []; });

const md = [
  '# But its my skin... : the current script',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} by \`npm run dialogue\` from the game data (src/game/content.ts and prologue.ts). Do not edit by hand: change the game, then regenerate.`,
  'Spoilers: this is the whole script. It is gitignored along with STORY.md.',
  '',
  `Start scene: ${START_SCENE}`,
  '',
];
for (const [id, s] of Object.entries(scenes)) {
  md.push(`## ${s.name} (\`${id}\`)`, '');
  where = s.name;
  const enter = rules(s.onEnter, '');
  if (enter.length) md.push('**On entering**', '', '```', ...enter, '```', '');
  for (const h of s.hotspots ?? []) {
    const body = rules(h.onTap, '');
    if (!body.length) continue;
    md.push(`**Tap: ${h.label}**${h.when ? ` (when ${cond(h.when)})` : ''}${h.exit ? ' [exit button]' : ''}`, '', '```', ...body, '```', '');
  }
  if (s.timer) md.push('**If you hesitate**', '', '```', ...fx(s.timer.fail), '```', '');
}
writeFileSync(join(root, 'DIALOGUE.md'), md.join('\n'));
console.log('Wrote DIALOGUE.md');
