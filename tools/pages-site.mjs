// Turns a build of the app into a folder GitHub Pages can serve at a custom domain.
// Pages has no rewrite rules, so every address that must answer 200 gets its own copy of the page
// (/orchard is served from orchard.html), and 404.html lets the app handle everything else.
//   node tools/pages-site.mjs <build folder> <new or empty folder> <domain>
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const [from, to, domain] = process.argv.slice(2);
if (!from || !to || !domain || !existsSync(join(from, 'index.html'))) {
  console.error('usage: node tools/pages-site.mjs <build folder> <new or empty folder> <domain>');
  process.exit(2);
}
if (existsSync(to) && readdirSync(to).length) {
  console.error(`refused: ${to} is not empty`);
  process.exit(2);
}

const FOUNDERS = 8; // the trees the orchard was planted with
const ids = Array.from({ length: FOUNDERS }, (_, i) => i + 1);
const ROUTES = ['story', 'about', 'how', 'journeys', 'garden', 'proof', 'questions', 'orchard', 'plant', 'graft', ...ids.map((i) => `tree/${i}`), ...ids.map((i) => `variety/${i}`)];

mkdirSync(to, { recursive: true });
cpSync(resolve(from), resolve(to), { recursive: true, filter: (src) => !src.endsWith('vercel.json') });
const page = readFileSync(join(from, 'index.html'));
for (const route of [...ROUTES, '404']) {
  const file = join(to, `${route}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page);
}
writeFileSync(join(to, '.nojekyll'), '');
writeFileSync(join(to, 'CNAME'), `${domain}\n`);
console.log(`${ROUTES.length} addresses with their own page, plus 404.html, for ${domain} in ${to}`);
