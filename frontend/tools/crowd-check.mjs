// O pior caso do painel: sala cheia, nomes no tamanho máximo e cada pessoa votando em um jogo diferente.
// Falha se algo passar da tela ou se a música ficar em silêncio entre uma tela e outra.
// CHECK_LANGUAGE=pt|en|es escolhe o idioma e SCREENSHOTS=<pasta> grava as telas.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AVATARS, GAMES, LIMITS, REACTIONS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { openBrowser, waitForOutput } from './browser.mjs';
import { killOnExit } from './cleanup.mjs';

const PORT = 4370 + Number(process.env.CHECK_PLAYERS ?? 0);
const ORIGIN = `http://localhost:${PORT}`;
const language = process.env.CHECK_LANGUAGE ?? 'pt';
const shots = process.env.SCREENSHOTS;
/** Até `LIMITS.crowd` pessoas, o painel usa o desenho mais espaçoso. */
const count = Number(process.env.CHECK_PLAYERS ?? LIMITS.playersPerRoom);
const SIZES = [
  [960, 540],
  [1280, 620],
  [1920, 940],
  [1024, 768],
  [1920, 1080],
];
/** Silêncio que ainda soa como a passagem de uma música para a outra. */
const MAX_SILENCE_MS = 400;
/** O `FitScreen` é a rede de segurança: encolher mais que isto pede outro desenho. */
const SMALLEST_FIT = 0.8;
const legacy = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const problems = [];
if (shots) await mkdir(shots, { recursive: true });

const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: { ...process.env, PORT: String(PORT), CLIENT_DIR: '../dist' },
});
killOnExit(server);
server.stderr.pipe(process.stderr);
let panel;
const people = [];
try {
  await waitForOutput(server, server.stdout, /listening/);
  panel = await openBrowser({
    name: 'panel',
    // Sem janela, o Chromium 68 sobrepõe as letras, e os textos ocupam menos do que na TV.
    headless: false,
    binary: join(legacy, 'chrome-linux/chrome'),
    env: { LD_LIBRARY_PATH: join(legacy, 'libs/usr/lib/x86_64-linux-gnu') },
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  await panel.goto(`${ORIGIN}/panel/`);
  await panel.evaluate(`localStorage.setItem('muvuki.language', '${language}')`);
  await panel.goto(`${ORIGIN}/panel/`);
  await panel.waitFor(`!!document.querySelector('[data-testid="create"]')`);
  await panel.evaluate(`document.querySelector('[data-testid="create"]').click()`);
  const code = await panel.waitFor(
    `(document.querySelector('[data-testid="code"]') || { textContent: '' }).textContent.trim()`,
  );

  const check = async (label) => {
    for (const [width, height] of SIZES) {
      await panel.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await panel.waitFor(`innerWidth === ${width} && innerHeight === ${height}`);
      await sleep(120);
      const [down, right, fit] = await panel.evaluate(`[
        document.documentElement.scrollHeight - innerHeight,
        document.documentElement.scrollWidth - innerWidth,
        document.documentElement.style.getPropertyValue('--muvuki-fit') || '1',
      ]`);
      if (fit < 1) console.log(`${label} ${width}x${height}: fit ${fit}`);
      if (fit < SMALLEST_FIT) problems.push(`${width}x${height} shrinks to ${fit} on ${label}`);
      if (down > 1 || right > 1)
        problems.push(`${width}x${height} overflows on ${label}: ${down}px, ${right}px`);
    }
    if (shots) await sleep(600);
    if (shots) await panel.screenshot(join(shots, `${label}.png`));
  };

  for (let index = 0; index < count; index++) {
    const socket = new WebSocket(`ws://localhost:${PORT}/ws`, { origin: ORIGIN });
    await once(socket, 'open');
    const name = `Wanderleia Mommmmmmm${index}`.slice(0, LIMITS.nameLength - 2) + (index + 10);
    const person = { socket, room: null, send: (data) => socket.send(JSON.stringify(data)) };
    socket.on('message', (data) => {
      const message = JSON.parse(data);
      if (message.type === 'state') person.room = message.room;
      if (message.type === 'error') problems.push(`server: ${message.code}`);
    });
    person.send({ type: 'player.join', code, name, avatar: AVATARS[index] });
    people.push(person);
  }
  await panel.waitFor(`document.querySelectorAll('.players li').length === ${count}`);
  await check('lobby');
  // O salão aberto por minutos chega à última página do mostruário, com a barra no fim.
  await panel.evaluate(`document.querySelector('.pages span').style.marginLeft = '99%'`);
  await check('lobby-last-page');

  // A música começa, e daqui em diante o silêncio é cronometrado.
  await panel.waitFor(`!!document.documentElement.dataset.music`);
  await panel.evaluate(`(() => {
    window.silences = [];
    let since = null;
    setInterval(() => {
      const isOn = !!document.documentElement.dataset.music;
      if (!isOn && since === null) since = performance.now();
      if (isOn && since !== null) {
        window.silences.push(Math.round(performance.now() - since));
        since = null;
      }
    }, 20);
  })()`);
  const all = (message) => people.forEach((person) => person.send(message));
  const longest = GAMES.filter((game) => game.minPlayers <= 4).slice(-people.length);
  people.forEach((person, index) =>
    person.send({ type: 'vote', choice: longest[index % longest.length].id }),
  );
  await panel.waitFor(
    `document.querySelectorAll('.game-votes mv-player').length === ${people.length}`,
  );
  await check('votes');
  // Gente que caiu, chat e reações por cima da votação.
  for (const { socket } of people.splice(-2)) socket.terminate();
  for (const person of people.slice(0, 3)) {
    person.send({ type: 'chat', text: 'mensagem bem comprida '.repeat(6).slice(0, 119) });
    person.send({ type: 'react', reaction: REACTIONS[0] });
  }
  await sleep(400);
  await check('votes-busy');

  all({ type: 'vote', choice: 'likely' });
  await sleep(200);
  all({ type: 'ready', ready: true });
  await panel.waitFor(`!!document.querySelector('[data-stage="guide"]')`);
  await check('guide');
  all({ type: 'ready', ready: true });
  await panel.waitFor(`!!document.querySelector('[data-stage^="likely-"]')`);
  await check('likely');
  const { round, options } = people[0].room.game;
  people.forEach((person, index) =>
    person.send({
      type: 'game.action',
      action: { type: 'choose', round, option: index % options.length },
    }),
  );
  await panel.waitFor(`!!document.querySelector('[data-stage="likely-reveal"]')`);
  await check('likely-reveal');
  const silences = await panel.evaluate('window.silences');
  console.log('silences:', silences.join(' ms, ') || 'none');
  if (silences.some((ms) => ms > MAX_SILENCE_MS))
    problems.push(`the music stops for ${Math.max(...silences)} ms`);
  problems.push(...panel.errors);
} catch (error) {
  problems.push(error.message);
} finally {
  for (const { socket } of people) socket.terminate();
  await panel?.close();
  server.kill();
  if (server.exitCode === null) await once(server, 'exit');
}
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log(`Crowded panel ok in ${language}`);
