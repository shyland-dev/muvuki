import type { IncomingMessage } from 'node:http';
import { join } from 'node:path';
import type { Duplex } from 'node:stream';
import fastifyStatic from '@fastify/static';
import { LIMITS, type ServerMessage } from '@muvuki/shared';
import Fastify from 'fastify';
import { WebSocketServer, type WebSocket } from 'ws';
import { Hub } from './hub.ts';
import type { Peer } from './room.ts';
import { parseMessage } from './schemas.ts';

const HEARTBEAT_MS = 15_000;
const MAX_BUFFERED_BYTES = 1_000_000;
/** Rajada permitida além da média por segundo. */
const BURST = 20;

export interface ServerOptions {
  /** Pasta com os builds `tv` e `phone`. Sem ela, só a API e o WebSocket sobem (desenvolvimento). */
  readonly clientDir?: string | undefined;
  /** Confia no `X-Forwarded-For`. Só ligar atrás do Caddy. */
  readonly trustProxy: boolean;
}

export async function createServer({ clientDir, trustProxy }: ServerOptions) {
  const app = Fastify({ logger: { level: 'warn' } });
  const hub = new Hub();
  const connectionsPerIp = new Map<string, number>();

  app.addHook('onSend', async (_request, reply) => {
    reply.headers({
      'Content-Security-Policy':
        "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
  });
  app.get('/api/health', async () => ({
    status: 'ok',
    rooms: hub.roomCount,
    connections: sockets.clients.size,
  }));

  if (clientDir) {
    // `no-cache` ainda guarda o arquivo, mas confere o ETag: um deploy nunca deixa a TV com versão antiga.
    await app.register(fastifyStatic, { root: clientDir, serve: false, cacheControl: false });
    const send = { headers: { 'Cache-Control': 'no-cache' } };
    app.get('/play', (_request, reply) => reply.redirect('/play/'));
    app.get<{ Params: { '*': string } }>('/play/*', (request, reply) => {
      const path = request.params['*'];
      reply.headers(send.headers);
      return reply.sendFile(path.includes('.') ? path : 'index.html', join(clientDir, 'phone'));
    });
    app.get<{ Params: { '*': string } }>('/*', (request, reply) => {
      const path = request.params['*'];
      reply.headers(send.headers);
      return reply.sendFile(path.includes('.') ? path : 'index.html', join(clientDir, 'tv'));
    });
  }

  const sockets = new WebSocketServer({ noServer: true, maxPayload: LIMITS.messageBytes });
  const alive = new WeakSet<WebSocket>();

  const clientIp = (request: IncomingMessage) => {
    // O Caddy acrescenta o IP real no fim da lista; o começo pode ser forjado pelo cliente.
    const forwarded = trustProxy && request.headers['x-forwarded-for'];
    return (
      (forwarded ? String(forwarded).split(',').at(-1)!.trim() : request.socket.remoteAddress) ??
      'unknown'
    );
  };

  const refuse = (socket: Duplex, status: string) =>
    socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);

  app.server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    const { origin, host } = request.headers;
    if (request.url !== '/ws') return refuse(socket, '404 Not Found');
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
      return refuse(socket, '403 Forbidden');
    const ip = clientIp(request);
    if (sockets.clients.size >= LIMITS.connections)
      return refuse(socket, '503 Service Unavailable');
    if ((connectionsPerIp.get(ip) ?? 0) >= LIMITS.connectionsPerIp)
      return refuse(socket, '429 Too Many Requests');
    sockets.handleUpgrade(request, socket, head, (client) => accept(client, ip));
  });

  function accept(client: WebSocket, ip: string): void {
    connectionsPerIp.set(ip, (connectionsPerIp.get(ip) ?? 0) + 1);
    alive.add(client);

    const send = (message: ServerMessage) => {
      if (client.readyState !== client.OPEN) return;
      if (client.bufferedAmount > MAX_BUFFERED_BYTES) return client.terminate();
      client.send(JSON.stringify(message));
    };
    const peer: Peer = {
      send,
      close: (reason) => {
        send({ type: 'closed', reason });
        client.close(1000);
      },
    };

    let tokens = BURST;
    let refilledAt = Date.now();
    client.on('message', (data, isBinary) => {
      const now = Date.now();
      tokens = Math.min(BURST, tokens + ((now - refilledAt) / 1000) * LIMITS.messagesPerSecond);
      refilledAt = now;
      if (tokens < 1) return client.close(1008);
      tokens--;
      const message = isBinary ? null : parseMessage(data.toString());
      const error = message ? hub.handle(peer, ip, message) : 'invalid_message';
      if (error) send({ type: 'error', code: error });
    });
    client.on('pong', () => alive.add(client));
    client.on('error', () => client.terminate());
    client.on('close', () => {
      hub.disconnect(peer);
      const left = (connectionsPerIp.get(ip) ?? 1) - 1;
      if (left) connectionsPerIp.set(ip, left);
      else connectionsPerIp.delete(ip);
    });
  }

  const heartbeat = setInterval(() => {
    for (const client of sockets.clients) {
      if (!alive.delete(client)) client.terminate();
      else client.ping();
    }
  }, HEARTBEAT_MS);

  app.addHook('preClose', async () => {
    clearInterval(heartbeat);
    hub.closeAll('server_restart');
    for (const client of sockets.clients) client.close(1001);
  });

  return app;
}
