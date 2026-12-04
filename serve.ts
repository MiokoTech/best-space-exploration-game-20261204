// Vela Drift — serve game/ locally for play-testing.
//   node serve.ts
// then open http://localhost:8080 in a desktop browser.
// Node 22, standard library only; serves nothing but this folder.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const port = Number(process.env.PORT ?? 8080);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer(async (request, response) => {
  const path = request.url === '/' ? 'index.html' : decodeURIComponent(request.url.split('?')[0].slice(1));
  const file = join(root, path);
  if (!file.startsWith(root)) {
    response.writeHead(403);
    response.end('forbidden');
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('not found');
  }
});

server.listen(port, () => {
  console.log('Vela Drift at http://localhost:' + port + '/');
  console.log('Showcase scenes: ?demo=1 (Thessa) ?demo=2 (Mirell) ?demo=3 (Orbital) ?demo=4 (Veil)');
});
