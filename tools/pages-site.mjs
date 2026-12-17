// Turns a build of the app into a folder GitHub Pages can serve.
// Pages has no rewrite rules, so every address that must answer 200 gets its own copy of the page
// (/orchard is served from orchard.html), and 404.html lets the app handle everything else.
//   node tools/pages-site.mjs <build folder> <new or empty folder> <domain or address>
// A bare domain ("example.org") is served from its root and gets a CNAME file. A full address with a path
// ("https://name.github.io/repo/") needs a build made with BUDWOOD_BASE=/repo/; the pages' own absolute addresses
// are rewritten to it.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const HOME = 'https://budwood.click'; // the address the sources are written for

const [from, to, address] = process.argv.slice(2);
if (!from || !to || !address || !existsSync(join(from, 'index.html'))) {
  console.error('usage: node tools/pages-site.mjs <build folder> <new or empty folder> <domain or address>');
  process.exit(2);
}
if (existsSync(to) && readdirSync(to).length) {
  console.error(`refused: ${to} is not empty`);
  process.exit(2);
}

const url = new URL(address.includes('://') ? address : `https://${address}`);
const base = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
const own = `${url.origin}${base.slice(0, -1)}`;

// GitHub Pages answers an address that has no file of its own through 404.html: the app opens, but with the
// status 404, which a link preview or a robot reads as a dead page. The orchard grows after the site is packed,
// so the trees, varieties and cuttings to come get their pages ahead of time (past this number the status is 404 again).
const AHEAD = 120;
const ids = Array.from({ length: AHEAD }, (_, i) => i + 1);
const ROUTES = ['story', 'about', 'how', 'journeys', 'garden', 'proof', 'questions', 'orchard', 'plant', 'graft', ...ids.map((i) => `tree/${i}`), ...ids.map((i) => `variety/${i}`), ...ids.map((i) => `cutting/${i}`)];

mkdirSync(to, { recursive: true });
cpSync(resolve(from), resolve(to), { recursive: true, filter: (src) => !src.endsWith('vercel.json') });

const rewrite = (name, pairs) => {
  const file = join(to, name);
  if (!existsSync(file)) return;
  let text = readFileSync(file, 'utf8');
  for (const [a, b] of pairs) text = text.replaceAll(a, b);
  writeFileSync(file, text);
};

if (own !== HOME) for (const name of ['index.html', 'entry.html', 'llms.txt', 'robots.txt', 'sitemap.xml']) rewrite(name, [[HOME, own]]);
if (base !== '/') {
  if (!readFileSync(join(from, 'index.html'), 'utf8').includes(`${base}assets/`)) {
    console.error(`refused: the build was not made with BUDWOOD_BASE=${base}`);
    process.exit(2);
  }
  rewrite('index.html', [['href="/entry.html"', `href="${base}entry.html"`]]);
  rewrite('entry.html', ['', 'llms.txt', 'favicon.svg?v=bud2'].map((f) => [`href="/${f}"`, `href="${base}${f}"`]));
  rewrite('manifest.webmanifest', [['"/', `"${base}`]]);
}

const page = readFileSync(join(to, 'index.html'));
for (const route of [...ROUTES, '404']) {
  const file = join(to, `${route}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page);
}
writeFileSync(join(to, '.nojekyll'), '');
if (base === '/') writeFileSync(join(to, 'CNAME'), `${url.hostname}\n`);
console.log(`${ROUTES.length} addresses with their own page, plus 404.html, for ${own} in ${to}`);
