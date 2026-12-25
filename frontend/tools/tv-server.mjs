// Servidor de teste: entrega o build da TV e responde ao ping do WebSocket. Uso: node tools/tv-server.mjs [porta] [pasta]
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { WebSocketServer } from 'ws';

const port = Number(process.argv[2] ?? 4300);
const root = resolve(process.argv[3] ?? 'dist/tv/browser');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = resolve(root, `.${path === '/' ? '/index.html' : path}`);
  if (!file.startsWith(root + sep)) return response.writeHead(403).end();
  try {
    const body = await readFile(file);
    response
      .writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      .end(body);
    if (path === '/') console.log(`request: ${request.headers['user-agent']}`);
  } catch {
    response.writeHead(404).end();
  }
});
new WebSocketServer({ server, path: '/ws', maxPayload: 1024 }).on('connection', (socket) => {
  socket.on('message', () => socket.send('pong'));
  socket.on('error', () => socket.close());
});
server.listen(port, () => console.log(`http://localhost:${port}`));
