import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { LIMITS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { createServer } from '../src/server.ts';

let app: Awaited<ReturnType<typeof createServer>>;
let host = '';
before(async () => {
  app = await createServer({ trustProxy: true });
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
  for (let index = 0; index < 60; index++) socket.send('x');
  const [code] = await once(socket, 'close');
  assert.equal(code, 1008);
});

test('drops oversized messages', async () => {
  const socket = connect('4.4.4.4');
  await once(socket, 'open');
  socket.send('x'.repeat(LIMITS.messageBytes + 1));
  const [code] = await once(socket, 'close');
  assert.equal(code, 1009);
});
