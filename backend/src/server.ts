import { createHash } from 'node:crypto';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { join } from 'node:path';
import type { Duplex } from 'node:stream';
import fastifyStatic from '@fastify/static';
import { LIMITS, RANKING_PERIODS, type ServerMessage } from '@muvuki/shared';
import Fastify from 'fastify';
import { WebSocketServer, type WebSocket } from 'ws';
import { Hub, type HubSnapshot } from './hub.ts';
import { Profiles } from './profiles.ts';
import type { Peer } from './room.ts';
import { key as keySchema, parseMessage } from './schemas.ts';

const HEARTBEAT_MS = 15_000;
const KEY_COOKIE = /(?:^|; )muvuki_key=([^;]+)/;
/** O máximo que os navegadores aceitam. Cada visita renova. */
const KEY_SECONDS = 400 * 86_400;
const MAX_BUFFERED_BYTES = 1_000_000;
/** Rajada permitida além da média por segundo. */
const BURST = 20;
/** Mensagens ignoradas em sequência até a conexão cair. */
const MAX_DROPPED = 200;
/** O nome muda com o conteúdo. No painel não vale: o pós-build altera os arquivos sem mudar o nome. */
const HASHED_FILE = /^[\w-]+-[A-Z\d]{8}\.(js|css)$/;
/** Só este endereço entra nas buscas: o de teste mostra o mesmo site. */
const PUBLIC_HOST = 'muvuki.party';
/** Entre dois registros de conexão recusada: basta um exemplo, e ninguém enche o log de propósito. */
const REFUSAL_LOG_MS = 10_000;
/** Quem digita o endereço em uma TV quer o painel, e não o site. `TV` solto cobre os navegadores de Android. */
const TV_AGENT =
  /Web0S|SmartTV|SMART-TV|Tizen|NetCast|BRAVIA|GoogleTV|\bTV\b|CrKey|\bAFT|VIDAA|HbbTV|Roku/;

export interface ServerOptions {
  /** Pasta com os builds `panel`, `player` e `site`. Sem ela, só a API e o WebSocket sobem (desenvolvimento). */
  readonly clientDir?: string | undefined;
  /** Confia no `X-Forwarded-For`. Só ligar atrás do Caddy. */
  readonly trustProxy: boolean;
  /** Arquivo em que as salas passam de uma versão do servidor para a outra. Sem ele, reiniciar derruba as salas. */
  readonly stateFile?: string | undefined;
  /** Banco dos perfis. Sem ele, os perfis duram até o servidor reiniciar. */
  readonly dataFile?: string | undefined;
  /** Versão publicada, que aparece ao lado do nome. */
  readonly release?: string | undefined;
}

/** Recupera as salas da versão anterior. Um problema no arquivo não impede o servidor de subir. */
async function restoreRooms(hub: Hub, file: string): Promise<void> {
  try {
    hub.restore(JSON.parse(await readFile(file, 'utf8')) as HubSnapshot);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
      console.error('Could not restore the rooms:', error);
  }
}

/** Um problema no banco não impede ninguém de jogar: os perfis passam a durar até o servidor reiniciar. */
function openProfiles(file: string | undefined): Profiles {
  try {
    return new Profiles(file);
  } catch (error) {
    console.error('Could not open the profiles:', error);
    return new Profiles();
  }
}

/** Páginas com a versão marcada, para elas saberem quando recarregar. */
async function loadPages(clientDir: string, release: string) {
  const [panel, player] = await Promise.all(
    ['panel', 'player'].map((name) => readFile(join(clientDir, name, 'index.html'), 'utf8')),
  );
  const version = createHash('sha256')
    .update(panel! + player! + release)
    .digest('hex')
    .slice(0, 12);
  const mark = (html: string) =>
    html.replace(
      '</head>',
      `<meta name="version" content="${version}" /><meta name="release" content="${release}" /></head>`,
    );
  return { version, panel: mark(panel!), player: mark(player!) };
}

/**
 * As páginas trazem o endereço público, mas a prévia de um link compartilhado precisa da imagem de onde a pessoa está.
 * O endereço vem de quem pede: só entra no HTML se parecer mesmo um endereço.
 */
function withHost(html: string, host: string): string {
  if (!/^[a-z\d.-]+(:\d+)?$/i.test(host)) return html;
  return html.replace(
    /(property="og:(?:url|image)" content="https:\/\/)muvuki\.party/g,
    (_, start: string) => start + host,
  );
}

/** Endereço e HTML de cada página do site: `jogos/domino.html` responde em `/jogos/domino`. */
async function loadSite(folder: string): Promise<ReadonlyMap<string, string>> {
  const files = (await readdir(folder, { recursive: true })).filter((name) =>
    name.endsWith('.html'),
  );
  const entries = files.map(async (name): Promise<[string, string]> => {
    const path = name.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1');
    return [path.replace(/\.html$/, ''), await readFile(join(folder, name), 'utf8')];
  });
  return new Map(await Promise.all(entries));
}

export async function createServer({
  clientDir,
  trustProxy,
  stateFile,
  dataFile,
  release = 'dev',
}: ServerOptions) {
  const app = Fastify({ logger: { level: 'warn' } });
  const profiles = openProfiles(dataFile);
  const hub = new Hub(profiles);
  if (stateFile) {
    await restoreRooms(hub, stateFile);
    // Só apaga depois de estar no ar: se a versão nova não subir, a anterior volta e encontra as salas.
    app.addHook('onListen', () => rm(stateFile, { force: true }));
  }
  const pages = clientDir ? await loadPages(clientDir, release) : null;
  const connectionsPerIp = new Map<string, number>();

  app.addHook('onSend', async (request, reply) => {
    // Quem assiste à partida vê o painel dentro da página do próprio aparelho.
    const ancestors = request.url.startsWith('/panel/watch/') ? "'self'" : "'none'";
    reply.headers({
      'Content-Security-Policy': `default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'self'; form-action 'none'; frame-ancestors ${ancestors}`,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
  });
  app.get('/api/health', async () => ({
    status: 'ok',
    release,
    // As páginas paradas comparam com a delas.
    version: pages?.version ?? null,
    updating: hub.isUpdating,
    // Quem publica só troca o servidor com zero aqui.
    playing: hub.holdingCount,
    rooms: hub.roomCount,
    connections: sockets.clients.size,
  }));

  app.get('/api/rooms', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return { rooms: hub.listRooms() };
  });

  app.get<{ Querystring: { period?: string } }>('/api/ranking', async ({ query }, reply) => {
    reply.header('Cache-Control', 'no-store');
    const period = RANKING_PERIODS.find((item) => item === query.period) ?? 'month';
    return { entries: profiles.ranking(period) };
  });

  // A chave vai no corpo: em um endereço, ela ficaria nos registros do proxy.
  for (const action of ['own', 'delete'] as const)
    app.post<{ Body: { key?: unknown } | null }>(
      `/api/profile/${action}`,
      { bodyLimit: 1_000 },
      async ({ body }, reply) => {
        reply.header('Cache-Control', 'no-store');
        const { data: key } = keySchema.safeParse(body?.key);
        if (!key) return reply.code(400).send({ error: 'invalid_key' });
        if (action === 'own') return { profile: profiles.own(key) };
        return { deleted: profiles.remove(key) };
      },
    );

  // A segunda cópia da chave: o Safari apaga em poucos dias o que a página guarda, mas não um cookie do servidor.
  app.post<{ Body: { key?: unknown } | null }>(
    '/api/profile/device',
    { bodyLimit: 1_000 },
    async ({ body, headers, protocol }, reply) => {
      reply.header('Cache-Control', 'no-store');
      const saved = KEY_COOKIE.exec(headers.cookie ?? '')?.[1];
      const { data: key } = keySchema.safeParse(body?.key ?? saved);
      if (!key) return { key: null };
      const secure = protocol === 'https' ? '; Secure' : '';
      reply.header(
        'Set-Cookie',
        `muvuki_key=${key}; Path=/api/profile; Max-Age=${KEY_SECONDS}; HttpOnly; SameSite=Strict${secure}`,
      );
      return { key };
    },
  );

  app.post<{ Body: { from?: unknown; to?: unknown } | null }>(
    '/api/profile/merge',
    { bodyLimit: 1_000 },
    async ({ body }, reply) => {
      reply.header('Cache-Control', 'no-store');
      const [from, to] = [keySchema.safeParse(body?.from), keySchema.safeParse(body?.to)];
      if (!from.data || !to.data) return reply.code(400).send({ error: 'invalid_key' });
      return { merged: profiles.merge(from.data, to.data) };
    },
  );

  if (clientDir && pages) {
    const site = await loadSite(join(clientDir, 'site'));
    // Só os que existem: um 404 não pode ficar guardado no aparelho.
    const lasting = new Set(
      (await readdir(join(clientDir, 'player'))).filter((file) => HASHED_FILE.test(file)),
    );
    // `no-cache` ainda guarda o arquivo, mas confere o ETag: um deploy nunca deixa o painel com versão antiga.
    await app.register(fastifyStatic, {
      root: clientDir,
      serve: false,
      cacheControl: false,
      preCompressed: true,
    });
    for (const name of ['panel', 'player'] as const) {
      const base = name === 'panel' ? '/panel' : '/play';
      app.get(base, (_request, reply) => reply.redirect(`${base}/`));
      app.get<{ Params: { '*': string } }>(`${base}/*`, (request, reply) => {
        const path = request.params['*'];
        // Salas e telas de jogo não são páginas para achar em uma busca.
        reply.headers({ 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' });
        if (!path.includes('.'))
          return reply.type('text/html').send(withHost(pages[name], request.host));
        if (name === 'player' && lasting.has(path))
          reply.header('Cache-Control', 'public, max-age=31536000, immutable');
        return reply.sendFile(path, join(clientDir, name));
      });
    }
    // O endereço antigo do painel, que ainda está aberto e salvo em algumas telas.
    app.get('/tv', (_request, reply) => reply.redirect('/panel/', 301));
    app.get<{ Params: { '*': string } }>('/tv/*', (request, reply) =>
      reply.redirect(`/panel/${encodeURI(request.params['*'])}`, 301),
    );
    app.get<{ Params: { '*': string } }>('/*', (request, reply) => {
      const path = request.params['*'];
      reply.header('Cache-Control', 'no-cache');
      if (request.host !== PUBLIC_HOST) reply.header('X-Robots-Tag', 'noindex');
      if (!path) {
        reply.header('Vary', 'User-Agent');
        if (TV_AGENT.test(request.headers['user-agent'] ?? '')) return reply.redirect('/panel/');
      }
      if (path.includes('.') && !path.endsWith('.html'))
        return reply.sendFile(path, join(clientDir, 'site'));
      const page = site.get(path);
      if (page && path !== '404') return reply.type('text/html').send(withHost(page, request.host));
      if (site.has(`${path}/`)) return reply.redirect(`/${path}/`, 301);
      return reply.code(404).type('text/html').send(site.get('404'));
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

  let refusalLoggedAt = 0;
  /** O navegador não conta à página por que foi recusado: o motivo fica no log, sem o IP. */
  const refuse = (socket: Duplex, status: string, { headers }: IncomingMessage) => {
    socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
    if (Date.now() - refusalLoggedAt < REFUSAL_LOG_MS) return;
    refusalLoggedAt = Date.now();
    const cut = (text = '') => text.slice(0, 300);
    app.log.warn(
      { status, origin: cut(headers.origin), agent: cut(headers['user-agent']) },
      'WebSocket refused',
    );
  };

  app.server.on('upgrade', (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    const { origin, host } = request.headers;
    if (request.url !== '/ws') return refuse(socket, '404 Not Found', request);
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
      return refuse(socket, '403 Forbidden', request);
    const ip = clientIp(request);
    if (sockets.clients.size >= LIMITS.connections)
      return refuse(socket, '503 Service Unavailable', request);
    if ((connectionsPerIp.get(ip) ?? 0) >= LIMITS.connectionsPerIp)
      return refuse(socket, '429 Too Many Requests', request);
    sockets.handleUpgrade(request, socket, head, (client) => accept(client, ip));
  });

  function accept(client: WebSocket, ip: string): void {
    connectionsPerIp.set(ip, (connectionsPerIp.get(ip) ?? 0) + 1);
    alive.add(client);

    const send = (message: ServerMessage) => {
      if (client.readyState !== client.OPEN) return;
      if (client.bufferedAmount > MAX_BUFFERED_BYTES) return client.terminate();
      const isWelcome = message.type === 'welcome' && pages;
      client.send(JSON.stringify(isWelcome ? { ...message, version: pages.version } : message));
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
    let dropped = 0;
    client.on('message', (data, isBinary) => {
      const now = Date.now();
      tokens = Math.min(BURST, tokens + ((now - refilledAt) / 1000) * LIMITS.messagesPerSecond);
      refilledAt = now;
      // O excesso é ignorado: uma tecla presa não pode tirar a pessoa da sala. Só cai quem insiste.
      if (tokens === BURST) dropped = 0;
      if (tokens < 1) return ++dropped > MAX_DROPPED ? client.close(1008) : undefined;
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
    if (!(stateFile && (await saveRooms(stateFile)))) hub.closeAll('server_restart');
    for (const client of sockets.clients) client.close(1001);
  });
  app.addHook('onClose', async () => profiles.close());

  async function saveRooms(file: string): Promise<boolean> {
    try {
      // Confere se dá para gravar antes de parar as salas. O arquivo tem os tokens dos jogadores.
      await writeFile(file, '', { mode: 0o600 });
      await writeFile(file, JSON.stringify(hub.suspend()));
      return true;
    } catch (error) {
      console.error('Could not save the rooms:', error);
      return false;
    }
  }

  return { app, hub };
}
