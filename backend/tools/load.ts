// Teste de carga: enche o servidor até o limite de conexões, com salas cheias, com todos jogando, e mede o atraso das respostas.
// Uso: node backend/tools/load.ts [url]. O servidor precisa de TRUST_PROXY=1, para cada sala ter um IP simulado.
import { AVATARS, LIMITS, type ClientMessage, type ServerMessage } from '@muvuki/shared';
import { WebSocket } from 'ws';

const url = process.argv[2] ?? 'http://localhost:3000';
const DURATION_MS = 20_000;
/** Cada sala tem um painel e todas as vagas ocupadas. */
const ROOMS = Math.floor(LIMITS.connections / (LIMITS.playersPerRoom + 1));
const delays: number[] = [];
let messages = 0;
let failures = 0;
let finished = false;
const closeCodes = new Map<number, number>();

function connect(ip: string, first: ClientMessage, onMessage: (message: ServerMessage) => void) {
  const socket = new WebSocket(`${url.replace('http', 'ws')}/ws`, {
    origin: url,
    headers: { 'X-Forwarded-For': ip },
  });
  const send = (message: ClientMessage) =>
    socket.readyState === socket.OPEN && socket.send(JSON.stringify(message));
  socket.on('open', () => send(first));
  socket.on('error', () => failures++);
  socket.on('close', (code) => {
    if (finished) return;
    failures++;
    closeCodes.set(code, (closeCodes.get(code) ?? 0) + 1);
  });
  socket.on('message', (data) => {
    messages++;
    const message = JSON.parse(data.toString()) as ServerMessage;
    if (message.type === 'error' || message.type === 'closed') failures++;
    onMessage(message);
  });
  return { socket, send };
}

const sockets: WebSocket[] = [];
const timers: NodeJS.Timeout[] = [];

async function openRoom(index: number): Promise<void> {
  const ip = `10.0.0.${index + 1}`;
  const code = await new Promise<string>((resolve) => {
    const screen = connect(ip, { type: 'screen.create' }, (message) => {
      if (message.type === 'welcome') resolve(message.code);
    });
    sockets.push(screen.socket);
  });
  for (let player = 0; player < LIMITS.playersPerRoom; player++) {
    let sentAt = 0;
    let answeredRound = 0;
    const join = { type: 'player.join', code, name: `P${player}`, avatar: AVATARS[0] } as const;
    const { socket, send } = connect(ip, join, (message) => {
      if (message.type !== 'state') return;
      if (sentAt) delays.push(performance.now() - sentAt);
      sentAt = 0;
      const { game } = message.room;
      if (game?.id !== 'guess' || game.phase !== 'answering' || game.round === answeredRound)
        return;
      answeredRound = game.round;
      send({ type: 'game.action', action: { type: 'guess', value: player } });
    });
    sockets.push(socket);
    timers.push(
      setInterval(() => {
        sentAt = performance.now();
        send({ type: 'vote', choice: 'guess' });
        send({ type: 'ready', ready: true });
      }, 1_000),
    );
  }
}

await Promise.all(Array.from({ length: ROOMS }, (_, index) => openRoom(index)));
await new Promise((resolve) => setTimeout(resolve, DURATION_MS));
const health = (await (await fetch(`${url}/api/health`)).json()) as object;
finished = true;
timers.forEach(clearInterval);
sockets.forEach((socket) => socket.terminate());

delays.sort((a, b) => a - b);
const percentile = (share: number) => Math.round(delays[Math.floor(delays.length * share)] ?? NaN);
console.log({
  ...health,
  messagesPerSecond: Math.round(messages / (DURATION_MS / 1000)),
  failures,
  closeCodes,
  p50: percentile(0.5),
  p99: percentile(0.99),
});
process.exit(failures ? 1 : 0);
