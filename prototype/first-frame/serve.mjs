// Serves the first frame on this computer only: node prototype/first-frame/serve.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = Number(process.env.PORT ?? 4611);
const root = new URL('./', import.meta.url);
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json' };

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const name = path === '/' ? 'index.html' : path.slice(1);
  const type = types[name.split('.').pop()];
  try {
    if (!type || !/^[\w.-]+$/.test(name)) throw new Error('not served');
    const body = await readFile(new URL(name, root));
    res.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`First frame: http://localhost:${PORT}`));
