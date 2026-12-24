// addresses.tsv lists every published address with the opening words of its text.
// 'npm test' compares the text with it, so that no published address is lost or moves
// to another paragraph. 'npm run lock' writes it again after a deliberate change.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { addresses, load, plain } from './parse.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = `${root}addresses.tsv`;

const pairs = s => {
  const letters = s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
  return Array.from({ length: Math.max(0, letters.length - 1) }, (_, i) => letters.slice(i, i + 2));
};
// 1 for the same letters, near 0 for a different text. A corrected word keeps it high.
export function likeness(a, b) {
  const x = pairs(a), y = pairs(b);
  if (!x.length || !y.length) return x.length === y.length ? 1 : 0;
  const left = [...y];
  const same = x.filter(p => left.includes(p) && left.splice(left.indexOf(p), 1)).length;
  return 2 * same / (x.length + y.length);
}

export const opening = src => plain(src).slice(0, 60).trim();
export const current = () => new Map([...addresses(load(root))].map(([address, src]) => [address, opening(src)]));
export const locked = () => new Map(readFileSync(file, 'utf8').trim().split('\n').map(l => l.split('\t')));

// The published addresses that are gone, or that now open another text.
export function broken(before, now) {
  const out = [];
  for (const [address, text] of before) {
    if (!now.has(address)) out.push(`${address} is gone. It was: ${text}`);
    else if (likeness(text, now.get(address)) < 0.6) out.push(`${address} was: ${text}\n  and is now: ${now.get(address)}`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = current();
  let before = new Map();
  try { before = locked(); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const lost = broken(before, now);
  if (lost.length && !process.argv.includes('--force')) {
    console.error(`${lost.length} published addresses would break:\n${lost.join('\n')}\n\nSee "Addresses" in README.md. To write the file anyway: npm run lock -- --force`);
    process.exit(1);
  }
  writeFileSync(file, [...now].map(l => l.join('\t')).join('\n') + '\n');
  console.log(`${now.size} addresses, ${[...now.keys()].filter(a => !before.has(a)).length} new`);
}
