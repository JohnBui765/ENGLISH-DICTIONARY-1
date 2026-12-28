// Rewrites VERSION and PRECACHE in sw.js from the app's files.
// Usage: node tools/update-sw.mjs          (write)
//        node tools/update-sw.mjs --check  (exit 1 if sw.js is out of date)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(join(root, d)).flatMap((f) => {
  const p = join(d, f);
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
});
export function precacheList() {
  const files = ['index.html', 'manifest.webmanifest', 'data/index.json', 'data/manifest.json',
    ...walk('css'), ...walk('js'), ...walk('icons'), ...readdirSync(join(root, 'data/open')).filter((f) => f.endsWith('.json')).map((f) => `data/open/${f}`)];
  return ['./', ...[...new Set(files)].map((f) => f.split('\\').join('/')).sort()];
}
export function version(list) {
  const h = createHash('sha256');
  for (const f of list.slice(1)) { h.update(f); h.update(readFileSync(join(root, f))); }
  return h.digest('hex').slice(0, 10);
}
const list = precacheList();
const v = version(list);
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const next = sw
  .replace(/const VERSION = '[^']*';/, `const VERSION = '${v}';`)
  .replace(/const PRECACHE = \[[\s\S]*?\];/, `const PRECACHE = [\n${list.map((f) => `  '${f}',`).join('\n')}\n];`);
if (process.argv.includes('--check')) {
  if (next !== sw) { console.error('sw.js is out of date: run node tools/update-sw.mjs'); process.exit(1); }
  console.log(`sw.js is up to date (${v}, ${list.length} files)`);
} else {
  writeFileSync(join(root, 'sw.js'), next);
  console.log(`sw.js: version ${v}, ${list.length} files`);
}
