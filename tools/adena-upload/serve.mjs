// Serves the realm upload page on this computer only. The page packs the sources with tools/pack-realm.mjs and sends
// the two packages through Adena; every transaction is signed by you in Adena. Nothing else leaves this computer.
//   node tools/adena-upload/serve.mjs          (opens the page in the default browser)
//   node tools/adena-upload/serve.mjs --quiet  (serves without opening a browser)
import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 4611);
const here = new URL('./', import.meta.url);
const packer = fileURLToPath(new URL('../pack-realm.mjs', import.meta.url));
const pages = { '/': ['index.html', 'text/html; charset=utf-8'], '/upload.js': ['upload.js', 'text/javascript; charset=utf-8'] };

/** The two package objects for a namespace, made fresh by the packing script. */
async function packages(ns) {
  const out = await mkdtemp(join(tmpdir(), 'budwood-pack-'));
  await promisify(execFile)(process.execPath, [packer, '--ns', ns, '--out', out]);
  const read = async (name) => JSON.parse(await readFile(join(out, `${name}.package.json`), 'utf8'));
  return { growth: await read('growth'), orchard: await read('orchard') };
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/packages') {
      const ns = url.searchParams.get('ns') ?? '';
      if (!/^(g1[0-9a-z]{38}|nym-[a-z0-9-]+|[a-z][a-z0-9_]*)$/.test(ns)) return res.writeHead(400).end('Bad namespace');
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(await packages(ns)));
      return;
    }
    const hit = pages[url.pathname];
    if (!hit) return res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    res.writeHead(200, { 'content-type': hit[1], 'cache-control': 'no-store' }).end(await readFile(new URL(hit[0], here)));
  } catch (error) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end(String(error?.message ?? error));
  }
}).listen(PORT, '127.0.0.1', () => {
  const address = `http://localhost:${PORT}`;
  console.log(`Realm upload page: ${address}   (Ctrl+C stops it)`);
  if (!process.argv.includes('--quiet') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', address], { detached: true, stdio: 'ignore' }).unref();
});
