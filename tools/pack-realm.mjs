// Get the realm ready to upload: node tools/pack-realm.mjs --ns <namespace> [--out <folder>]
// <namespace> is the path part you choose: an address (g1...) or a registered name (nym-...).
// Rewrites the two placeholder paths used in the sources
//   gno.land/p/budwood/growth  ->  gno.land/p/<ns>/growth
//   gno.land/r/budwood/orchard ->  gno.land/r/<ns>/orchard   (and /r/budwood/orchard in the page links)
// and writes, into <folder> (default: a new folder beside the sources, kept out of the repository):
//   src/p/growth, src/r/orchard   the rewritten sources, so `gno test` can be run on exactly what is uploaded
//   growth.package.json, orchard.package.json   the `package` object of a /vm.m_addpkg message, test files left out
// Nothing is sent anywhere and no key is read.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const ns = arg('--ns');
if (!ns || !/^(g1[0-9a-z]{38}|nym-[a-z0-9-]+|[a-z][a-z0-9_]*)$/.test(ns)) { console.error('give --ns <address or name>'); process.exit(1); }
const root = resolve(new URL('../realm', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const out = resolve(arg('--out') || join(root, '..', '_pack'));
const fix = (s) => s
  .replaceAll('gno.land/p/budwood/growth', `gno.land/p/${ns}/growth`)
  .replaceAll('gno.land/r/budwood/orchard', `gno.land/r/${ns}/orchard`)
  .replaceAll('/r/budwood/orchard', `/r/${ns}/orchard`);

for (const [dir, name, path] of [['p/growth', 'growth', `gno.land/p/${ns}/growth`], ['r/orchard', 'orchard', `gno.land/r/${ns}/orchard`]]) {
  const files = [];
  mkdirSync(join(out, 'src', dir), { recursive: true });
  for (const f of readdirSync(join(root, dir)).sort()) {
    if (!/\.(gno|toml)$/.test(f)) continue;
    const body = fix(readFileSync(join(root, dir, f), 'utf8'));
    writeFileSync(join(out, 'src', dir, f), body);
    if (f.endsWith('_test.gno')) continue;
    files.push({ name: f, body });
  }
  const bytes = files.reduce((n, f) => n + Buffer.byteLength(f.body), 0);
  writeFileSync(join(out, `${name}.package.json`), JSON.stringify({ name, path, files }, null, 1));
  console.log(`${path}: ${files.length} files, ${bytes} bytes (storage deposit about ${(bytes * 100) / 1e6} GNOT at 100 ugnot a byte)`);
}
console.log(`written to ${out}`);
