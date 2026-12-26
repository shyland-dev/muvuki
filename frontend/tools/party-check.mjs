// Festa completa contra o servidor real: TV no Chromium 68, um celular em um Chromium atual e mais 7 jogadores simulados.
// Falha com erro de JS, tela da TV cortada, celular com rolagem lateral ou segredo aparecendo na TV.
// SCREENSHOTS=<pasta> grava as telas e abre a TV com janela: o headless do Chromium 68 sobrepõe letras.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { existsSync, globSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AVATARS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { openBrowser, waitForOutput } from './browser.mjs';

const PORT = 4390;
const PHONE = { width: 360, height: 740, deviceScaleFactor: 2, mobile: true };
const ORIGIN = `http://localhost:${PORT}`;
const BOTS = ['Bia', 'Caio', 'Duda', 'Enzo', 'Fernandinha', 'Gui', 'Maria Eduarda'];
const chromium68 = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const libraries = { LD_LIBRARY_PATH: join(chromium68, 'libs/usr/lib/x86_64-linux-gnu') };
const phoneBinary = [
  process.env.CHROMIUM,
  '/usr/bin/google-chrome',
  ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux64/chrome')),
].find((path) => path && existsSync(path));
if (!phoneBinary) throw new Error('No current Chromium found: set CHROMIUM');
const shots = process.env.SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Jogador simulado: responde sozinho a cada etapa do jogo. */
class Bot {
  room = null;
  answered = '';

  constructor(code, index) {
    this.index = index;
    this.socket = new WebSocket(`ws://localhost:${PORT}/ws`, { origin: ORIGIN });
    this.socket.on('open', () =>
      this.send({
        type: 'player.join',
        code,
        name: BOTS[index],
        avatar: AVATARS[(index * 2 + 1) % AVATARS.length],
      }),
    );
    this.socket.on('message', (data) => {
      const message = JSON.parse(data);
      assert(message.type !== 'error', `${BOTS[index]}: ${message.code}`);
      if (message.type === 'state') {
        this.room = message.room;
        this.play(message.room.game);
      }
    });
  }

  send(message) {
    this.socket.send(JSON.stringify(message));
  }

  play(game) {
    if (!game) return;
    const step = `${game.id}-${game.phase}-${game.round ?? ''}-${game.turn ?? ''}`;
    if (this.answered === step) return;
    const action = this.actionFor(game);
    if (!action) return;
    this.answered = step;
    this.send({ type: 'game.action', action });
  }

  actionFor(game) {
    const { you } = this.room;
    switch (`${game.id}-${game.phase}`) {
      case 'guess-answering':
        return { type: 'guess', value: 100 * (this.index + 1) };
      case 'reflex-go':
        return { type: 'tap', round: game.round, reactionMs: 200 + this.index * 40 };
      case 'impostor-secret':
      case 'impostor-discussion':
        return { type: 'seen' };
      case 'impostor-clues':
        return game.turn === you ? { type: 'clue', text: `dica bem comprida ${this.index}` } : null;
      case 'impostor-voting':
        return { type: 'accuse', playerId: impostorId() === you ? game.players[0] : impostorId() };
      case 'impostor-lastChance':
        return game.options && { type: 'word', word: game.options[0] };
    }
    return null;
  }
}

let bots = [];
const secrets = () => bots.map((bot) => ({ id: bot.room.you, ...bot.room.game?.secret }));
const secretWord = () => secrets().find((secret) => secret.word)?.word;
/** Se nenhum simulado é o impostor, é o celular, que entrou primeiro. */
const impostorId = () => secrets().find((secret) => secret.impostor)?.id ?? 'p1';

const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: { ...process.env, PORT: String(PORT), CLIENT_DIR: '../dist' },
});
server.stderr.pipe(process.stderr);
const pages = [];
try {
  await waitForOutput(server, server.stdout, /listening/);
  const tv = await openBrowser({
    name: 'tv',
    binary: join(chromium68, 'chrome-linux/chrome'),
    env: libraries,
    args: ['--window-size=1920,1080'],
    headless: !shots,
  });
  pages.push(tv);
  await tv.send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const phone = await openBrowser({
    name: 'phone',
    binary: phoneBinary,
    // O Chrome instalado no sistema já tem as bibliotecas dele.
    env: phoneBinary.startsWith('/usr/') ? {} : libraries,
  });
  pages.push(phone);
  await phone.send('Emulation.setDeviceMetricsOverride', PHONE);
  await phone.send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const seen = [];
  /** Espera a etapa na TV e confere se tudo cabe nas duas telas. */
  const stage = async (name, timeout) => {
    await tv.waitFor(`!!document.querySelector('[data-stage="${name}"]')`, timeout);
    await sleep(150);
    const label = `${String(seen.length + 1).padStart(2, '0')}-${name}`;
    seen.push(name);
    // A fonte da LG não tem emojis: na TV, todo ícone precisa ser imagem.
    const emoji = /\p{Emoji_Presentation}/u.exec(await tv.evaluate('document.body.innerText'));
    if (emoji) problems.push(`emoji as text on the tv, ${name}: ${emoji[0]}`);
    for (const page of pages) {
      await page.waitFor('[...document.images].every((image) => image.complete)');
      const broken = await page.evaluate(
        '[...document.images].filter((image) => !image.naturalWidth).map((image) => image.src)',
      );
      problems.push(...broken.map((src) => `image not loaded on ${name}: ${src}`));
    }
    if (shots) {
      await tv.screenshot(join(shots, `${label}-tv.png`));
      await phone.screenshot(join(shots, `${label}-phone.png`));
    }
    const [height, width] = await tv.evaluate(
      '[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]',
    );
    problems.push(
      ...(height > 1 || width > 1 ? [`tv overflows on ${name}: ${height}px, ${width}px`] : []),
    );
    const extra = await phone.evaluate('document.documentElement.scrollWidth - innerWidth');
    if (extra > 1) problems.push(`phone overflows on ${name}: ${extra}px`);
  };
  const problems = [];
  const button = (text) =>
    `[...document.querySelectorAll('button')].find((item) => !item.disabled && item.innerText.includes(${JSON.stringify(text)}))`;
  const tap = async (text) => {
    await phone.waitFor(`!!${button(text)}`);
    await phone.evaluate(`${button(text)}.click()`);
  };
  const type = async (field, value) => {
    await phone.waitFor(`!!document.querySelector('input[name="${field}"]')`);
    await phone.evaluate(`(() => {
      const input = document.querySelector('input[name="${field}"]');
      input.value = ${JSON.stringify(value)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  };
  const play = async (id, name) => {
    await tap(name);
    for (const bot of bots) bot.send({ type: 'vote', gameId: id });
    await tap('Ready');
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
  };

  // Diagnóstico
  await tv.goto(`${ORIGIN}/compat`);
  const text = (id) =>
    `document.querySelector('[data-testid="${id}"]')?.textContent`.replace('?.', '.');
  await tv.waitFor(
    `!!document.querySelector('[data-testid="socket"]') && ${text('socket')} === 'ok'`,
  );
  assert((await tv.evaluate(text('engine'))) === '68', 'the TV check must run on Chromium 68');

  // Entrada
  await tv.goto(`${ORIGIN}/`);
  await stage('home');
  await tv.evaluate(`document.querySelector('[data-testid="create"]').click()`);
  await stage('lobby');
  const code = await tv.evaluate(`${text('code')}.trim()`);
  await phone.goto(`${ORIGIN}/play/${code}`);
  // Abaixo de 16 px, o Safari do iPhone dá zoom ao focar o campo.
  for (const width of [320, 375, 390, 430, 360]) {
    await phone.send('Emulation.setDeviceMetricsOverride', { ...PHONE, width });
    await phone.waitFor(`innerWidth === ${width} && !!document.querySelector('input')`);
    const size = await phone.evaluate(
      `Math.min(...[...document.querySelectorAll('input')].map((input) => parseFloat(getComputedStyle(input).fontSize)))`,
    );
    assert(size >= 16, `input font is ${size}px at width ${width}: iPhone would zoom in`);
  }
  await type('name', 'Ana');
  await phone.waitFor(
    `document.images.length === ${AVATARS.length} && [...document.images].every((image) => image.naturalWidth)`,
  );
  if (shots) await phone.screenshot(join(shots, '00-join-phone.png'));
  await tap('Entrar');
  await phone.waitFor(`!!document.querySelector('app-lobby')`);
  bots = BOTS.map((_, index) => new Bot(code, index));
  await tv.waitFor(`document.querySelectorAll('app-lobby mv-player').length === 8`);
  await stage('lobby');

  // Palpite
  await play('guess', 'Palpite');
  await stage('guess-answering');
  await type('guess', '42,5');
  await tap('Enviar');
  await stage('guess-reveal');
  await tap('Encerrar jogo');
  await tap('Encerrar para todos?');
  await stage('lobby');

  // Impostor: o segredo não pode aparecer na TV antes do fim
  await play('impostor', 'Impostor');
  await stage('impostor-secret');
  const word = secretWord();
  assert(word, 'no player received the secret word');
  const assertHidden = async () => {
    const html = await tv.evaluate('document.documentElement.outerHTML');
    assert(!html.includes(word), 'the secret word leaked to the TV');
  };
  await assertHidden();
  await tap('Toque para ver');
  const impostor = impostorId() === 'p1';
  await phone.waitFor(
    `document.querySelector('.card').innerText.includes(${JSON.stringify(impostor ? 'impostor' : word)})`,
  );
  await tap('Já vi');
  await stage('impostor-clues');
  await type('clue', 'dica da ana');
  await tap('Enviar dica');
  await stage('impostor-discussion');
  await assertHidden();
  await tap('Pronto para votar');
  await stage('impostor-voting');
  await assertHidden();
  const target = await phone.evaluate(`document.querySelectorAll('.option').length`);
  assert(target === 7, `expected 7 accusation options, got ${target}`);
  const suspect = bots.find((bot) => bot.room.you === impostorId()) ?? bots[0];
  await tap(BOTS[suspect.index]);
  if (impostor) {
    await stage('impostor-lastChance');
    await assertHidden();
    await phone.evaluate(`document.querySelector('.stack button').click()`);
  }
  await stage('impostor-reveal');
  assert(
    (await tv.evaluate('document.body.innerText')).includes(word),
    'the TV must show the word at the end',
  );
  await stage('results');
  await tap('Próximo jogo');
  for (const bot of bots) bot.send({ type: 'ready', ready: true });
  await stage('lobby');

  // Celular recarregado volta para a mesma vaga
  await phone.goto(`${ORIGIN}/play/${code}`);
  await phone.waitFor(`!!document.querySelector('app-lobby')`);
  await tv.waitFor(`document.querySelectorAll('app-lobby mv-player').length === 8`);

  // Reflexo
  await play('reflex', 'Reflexo');
  await stage('reflex-waiting');
  await phone.waitFor(`!!document.querySelector('.pad.go')`);
  await sleep(150);
  await phone.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 180, y: 400 }],
  });
  await phone.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await stage('reflex-reveal');
  const reaction = await phone.evaluate(`document.querySelector('.pad strong').innerText`);
  assert(/^\d+ ms$/.test(reaction), `unexpected reaction on the phone: ${reaction}`);

  for (const page of pages) problems.push(...page.errors);
  assert(!problems.length, problems.join('\n'));
  console.log(`Party ok on Chromium 68 and phone (${seen.length} stages, reaction ${reaction})`);
} finally {
  for (const bot of bots) bot.socket.terminate();
  await Promise.all(pages.map((page) => page.close()));
  server.kill();
}
