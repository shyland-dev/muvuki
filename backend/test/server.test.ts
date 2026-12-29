import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { LIMITS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { createServer } from '../src/server.ts';

let app: Awaited<ReturnType<typeof createServer>>['app'];
let host = '';
before(async () => {
  ({ app } = await createServer({ trustProxy: true }));
  await app.listen({ port: 0, host: '127.0.0.1' });
  host = `127.0.0.1:${(app.server.address() as AddressInfo).port}`;
});
after(() => app.close());

const connect = (ip: string, origin = `http://${host}`) =>
  new WebSocket(`ws://${host}/ws`, { origin, headers: { 'X-Forwarded-For': ip } });

test('rejects other origins', async () => {
  const [, response] = await once(
    connect('1.1.1.1', 'https://evil.example').on('error', () => {}),
    'unexpected-response',
  );
  assert.equal(response.statusCode, 403);
});

test('limits connections per IP, ignoring forged addresses', async () => {
  const open = Array.from({ length: LIMITS.connectionsPerIp }, (_, index) =>
    connect(`9.9.9.${index}, 2.2.2.2`),
  );
  await Promise.all(open.map((socket) => once(socket, 'open')));
  const [, response] = await once(
    connect('8.8.8.8, 2.2.2.2').on('error', () => {}),
    'unexpected-response',
  );
  assert.equal(response.statusCode, 429);
  for (const socket of open) socket.terminate();
});

test('answers invalid messages and cuts floods', async () => {
  const socket = connect('3.3.3.3');
  await once(socket, 'open');
  socket.send('{"type":"nope"}');
  const [data] = await once(socket, 'message');
  assert.deepEqual(JSON.parse(String(data)), { type: 'error', code: 'invalid_message' });
  for (let index = 0; index < 400; index++) socket.send('x');
  const [code] = await once(socket, 'close');
  assert.equal(code, 1008);
});

test('ignores a short burst without leaving the room', async () => {
  const socket = connect('3.3.3.4');
  await once(socket, 'open');
  for (let index = 0; index < 80; index++) socket.send('x');
  const answer = await Promise.race([
    once(socket, 'close').then(() => 'closed'),
    new Promise((resolve) => setTimeout(() => resolve('open'), 400)),
  ]);
  assert.equal(answer, 'open');
  socket.terminate();
});

test('drops oversized messages', async () => {
  const socket = connect('4.4.4.4');
  await once(socket, 'open');
  socket.send('x'.repeat(LIMITS.messageBytes + 1));
  const [code] = await once(socket, 'close');
  assert.equal(code, 1009);
});

test('rooms survive a server update', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'muvuki-state-'));
  const stateFile = join(folder, 'rooms.json');
  const start = async () => {
    const server = await createServer({ trustProxy: false, stateFile });
    await server.app.listen({ port: 0, host: '127.0.0.1' });
    const address = `127.0.0.1:${(server.app.server.address() as AddressInfo).port}`;
    const open = async (message: object) => {
      const socket = new WebSocket(`ws://${address}/ws`, { origin: `http://${address}` });
      const messages: { type: string; code: string; token: string }[] = [];
      socket.on('message', (data) => messages.push(JSON.parse(String(data))));
      await once(socket, 'open');
      socket.send(JSON.stringify(message));
      while (!messages.length) await once(socket, 'message');
      return { messages, welcome: messages[0]! };
    };
    return { ...server, open };
  };
  try {
    const old = await start();
    const screen = await old.open({ type: 'screen.create' });
    const { code } = screen.welcome;
    const player = await old.open({ type: 'player.join', code, name: 'Ana', avatar: 'fox' });
    await old.app.close();
    assert.ok(!player.messages.some((message) => message.type === 'closed'));
    assert.ok(existsSync(stateFile));

    const next = await start();
    while (existsSync(stateFile)) await sleep(5);
    const { token } = player.welcome;
    const back = await next.open({ type: 'player.resume', code, token });
    assert.equal(back.welcome.type, 'welcome');
    const panel = await next.open({ type: 'screen.join', code, token: screen.welcome.token });
    assert.equal(panel.welcome.type, 'welcome');
    await next.app.close();
  } finally {
    await rm(folder, { recursive: true });
  }
});

test('serves the site, the panel and the player app', async () => {
  const clientDir = await mkdtemp(join(tmpdir(), 'muvuki-client-'));
  const files = {
    'panel/index.html': 'panel app',
    'panel/main.js': 'panel code',
    'player/index.html': 'player app',
    'player/main-ABCD1234.js': 'player code',
    'player/main-ABCD1234.js.br': 'small code',
    'site/index.html': 'home',
    'site/404.html': 'not found',
    'site/share.html': '<meta property="og:image" content="https://muvuki.party/a.jpg" />',
    'site/site.css': 'css',
    'site/en/index.html': 'english home',
    'site/jogos/domino.html': 'dominoes',
  };
  for (const [name, content] of Object.entries(files)) {
    await mkdir(join(clientDir, name, '..'), { recursive: true });
    await writeFile(join(clientDir, name), content);
  }
  const server = await createServer({ trustProxy: false, clientDir });
  try {
    const get = async (url: string, headers: Record<string, string> = {}) => {
      const answer = await server.app.inject({
        url,
        headers: { host: 'muvuki.party', ...headers },
      });
      const { location, 'x-robots-tag': robots } = answer.headers;
      return [answer.statusCode, location ?? answer.body, robots];
    };
    const lg = 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/68.0.3440.106';

    assert.deepEqual(await get('/'), [200, 'home', undefined]);
    // Uma página parada compara a versão dela com a do servidor.
    const health = await server.app.inject({ url: '/api/health' });
    assert.match(health.json<{ version: string }>().version, /^[\da-f]{12}$/);
    assert.deepEqual(await get('/', { 'user-agent': lg }), [302, '/panel/', undefined]);
    const tcl = 'Mozilla/5.0 (Linux; Android 11; Smart TV Pro) AppleWebKit/537.36 Chrome/90.0';
    assert.deepEqual(await get('/', { 'user-agent': tcl }), [302, '/panel/', undefined]);
    assert.deepEqual(await get('/jogos/domino', { 'user-agent': lg }), [
      200,
      'dominoes',
      undefined,
    ]);
    assert.deepEqual(await get('/en/'), [200, 'english home', undefined]);
    assert.deepEqual(await get('/en'), [301, '/en/', undefined]);
    assert.deepEqual(await get('/site.css'), [200, 'css', undefined]);
    assert.deepEqual(await get('/nada'), [404, 'not found', undefined]);
    assert.deepEqual(await get('/404'), [404, 'not found', undefined]);
    assert.equal((await get('/nada.js'))[0], 404);

    // Salas ficam fora das buscas, e o endereço de teste também.
    assert.deepEqual(await get('/tv'), [301, '/panel/', undefined]);
    assert.deepEqual(await get('/tv/compat'), [301, '/panel/compat', undefined]);
    assert.deepEqual(await get('/panel'), [302, '/panel/', undefined]);
    assert.deepEqual(await get('/panel/'), [200, 'panel app', 'noindex']);
    assert.deepEqual(await get('/panel/main.js'), [200, 'panel code', 'noindex']);
    assert.deepEqual(await get('/play/ABCDE'), [200, 'player app', 'noindex']);
    assert.deepEqual(await get('/', { host: 'staging.muvuki.party' }), [200, 'home', 'noindex']);
    // O arquivo com hash no nome fica guardado, e quem aceita recebe a versão comprimida.
    const code = async (file: string, encoding = '') => {
      const { headers, body, statusCode } = await server.app.inject({
        url: `/play/${file}`,
        headers: { 'accept-encoding': encoding },
      });
      return [statusCode, headers['cache-control'], headers['content-encoding'], body];
    };
    const forever = 'public, max-age=31536000, immutable';
    assert.deepEqual(await code('main-ABCD1234.js'), [200, forever, undefined, 'player code']);
    assert.deepEqual(await code('main-ABCD1234.js', 'gzip, br'), [
      200,
      forever,
      'br',
      'small code',
    ]);
    assert.deepEqual((await code('main-ZZZZ9999.js')).slice(0, 2), [404, 'no-cache']);
    // A prévia do link usa a imagem do endereço compartilhado, e nada além de um endereço entra no HTML.
    const image = async (host: string) => String((await get('/share', { host }))[1]);
    assert.match(await image('staging.muvuki.party'), /"https:\/\/staging\.muvuki\.party\/a\.jpg"/);
    assert.match(await image('"><script>'), /"https:\/\/muvuki\.party\/a\.jpg"/);
  } finally {
    await server.app.close();
    await rm(clientDir, { recursive: true });
  }
});
