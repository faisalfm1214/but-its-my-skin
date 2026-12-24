// Usage: npm run master-password
// Asks for a password (typing is hidden), then writes only a salted hash to src/engine/masterhash.ts.
import { webcrypto, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stdin, stdout } from 'node:process';

const ITER = 150000;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

function ask(q) {
  return new Promise((resolve) => {
    stdout.write(q);
    stdin.setRawMode?.(true); stdin.resume(); stdin.setEncoding('utf8');
    let v = '';
    const on = (c) => {
      for (const ch of c) {
        if (ch === '\r' || ch === '\n') { stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', on); stdout.write('\n'); resolve(v); return; }
        if (ch === '\u0003') process.exit(1);
        if (ch === '\u007f') v = v.slice(0, -1); else v += ch;
      }
    };
    stdin.on('data', on);
  });
}

const a = await ask('New master password: ');
if (a.length < 10) { console.error('Use at least 10 characters (it protects a public page).'); process.exit(1); }
const b = await ask('Again: ');
if (a !== b) { console.error('They do not match.'); process.exit(1); }
const salt = randomBytes(16).toString('hex');
const key = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(a), 'PBKDF2', false, ['deriveBits']);
const bits = await webcrypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITER }, key, 256);
const out = fileURLToPath(new URL('../src/engine/masterhash.ts', import.meta.url));
writeFileSync(out, `/** Salted PBKDF2 hash of the master-control password. Empty = nobody can unlock it.\n *  Set it with \`npm run master-password\` (the password itself is never stored). */\nexport const MASTER = { salt: '${salt}', hash: '${hex(bits)}', iterations: ${ITER} };\n`);
console.log('Saved. Rebuild or redeploy for it to take effect.');
