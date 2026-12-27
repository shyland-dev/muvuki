// Festa completa contra o servidor real: TV no Chromium 68, um celular em um Chromium atual e mais 7 ou 11 jogadores simulados.
// Falha com erro de JS, tela da TV cortada, celular com rolagem lateral ou segredo aparecendo na TV.
// CHECK_LANGUAGE=pt|en|es escolhe o idioma da partida (padrão: pt).
// SCREENSHOTS=<pasta> grava as telas e abre a TV com janela: o headless do Chromium 68 sobrepõe letras.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { existsSync, globSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AVATARS, AWARD_KINDS, CHOICES, LANGUAGES, LIMITS, REACTIONS } from '@muvuki/shared';
import { WebSocket } from 'ws';
import { LIKELY_PROMPTS } from '../../backend/src/games/likely-prompts.ts';
import { en } from '../projects/client/src/i18n/en.ts';
import { es } from '../projects/client/src/i18n/es.ts';
import { pt } from '../projects/client/src/i18n/pt.ts';
import { openBrowser, waitForOutput } from './browser.mjs';

const MESSAGES = { pt, en, es };
const language = process.env.CHECK_LANGUAGE ?? 'pt';
const t = MESSAGES[language];
if (!t) throw new Error(`Unknown CHECK_LANGUAGE: ${language}`);
/** Uma porta por idioma, para dar para rodar dois ao mesmo tempo. */
const PORT = 4390 + LANGUAGES.indexOf(language);
const PHONE = { width: 360, height: 740, deviceScaleFactor: 2, mobile: true };
const TV = { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false };
/** Com e sem a barra do navegador, HD, 4K e 4:3. A última é a das capturas. */
const TV_SCREENS = [
  [1920, 940],
  [1280, 720],
  [1280, 620],
  [3840, 2160],
  [1024, 768],
  [1920, 1080],
];
/** O painel também abre em notebooks e tablets. Em pé, ele pode rolar para baixo, mas não para o lado. */
const PANELS = [
  [1366, 768],
  [1440, 900],
  [1180, 820],
  [820, 1180],
];
/** O controle: celular pequeno, celular deitado, tablet nas duas posições e notebook. A última é a das capturas. */
const CONTROLS = [
  [320, 568],
  [740, 360],
  [820, 1180],
  [1180, 820],
  [1366, 768],
  [PHONE.width, PHONE.height],
];
const ORIGIN = `http://localhost:${PORT}`;
/** Chega com a sala cheia. */
const GUEST = 'Helena';
/** Jogadores na sala, contando o celular. */
const PLAYERS = Number(process.env.CHECK_PLAYERS ?? 8);
const BOTS = [
  'Bia',
  'Caio',
  'Duda',
  'Enzo',
  'Fernandinha',
  'Gui',
  'Maria Eduarda',
  'Isa',
  'João Pedro',
  'Karol',
  'Leo',
].slice(0, PLAYERS - 1);
const isFull = PLAYERS === LIMITS.playersPerRoom;
const chromium68 = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const libraries = { LD_LIBRARY_PATH: join(chromium68, 'libs/usr/lib/x86_64-linux-gnu') };
const phoneBinary = [
  process.env.CHROMIUM,
  '/usr/bin/google-chrome',
  ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux64/chrome')),
].find((path) => path && existsSync(path));
if (!phoneBinary) throw new Error('No current Chromium found: set CHROMIUM');
const shots = process.env.SCREENSHOTS;
/** Grava também os outros aparelhos: demora mais. */
const devices = shots && process.env.DEVICES;
if (shots) await mkdir(shots, { recursive: true });

/** Palavras que existem no idioma da partida. */
const WORDS = {
  pt: ['CARTA', 'LIVRO', 'PEDRA', 'NOITE'],
  en: ['HOUSE', 'RIVER', 'BREAD', 'NIGHT'],
  es: ['CARTA', 'LIBRO', 'PERRO', 'NOCHE'],
}[language];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Jogador simulado: responde sozinho a cada etapa do jogo. */
class Bot {
  room = null;
  answered = '';
  /** Segura a resposta, para a tela não passar antes da captura. */
  waits = false;
  sequence = [];

  constructor(code, index) {
    this.code = code;
    this.index = index;
    this.connect({
      type: 'player.join',
      code,
      name: BOTS[index] ?? GUEST,
      avatar: AVATARS[(index * 2 + 1) % AVATARS.length],
    });
  }

  connect(opening) {
    this.socket = new WebSocket(`ws://localhost:${PORT}/ws`, { origin: ORIGIN });
    this.socket.on('open', () => this.send(opening));
    this.socket.on('error', (error) => problems.push(`${BOTS[this.index]}: ${error.message}`));
    this.socket.on('message', (data) => {
      const message = JSON.parse(data);
      assert(message.type !== 'error', `${BOTS[this.index]}: ${message.code}`);
      if (message.type === 'welcome') this.token = message.token;
      if (message.type === 'state') {
        this.room = message.room;
        this.play(message.room.game);
      }
    });
  }

  resume() {
    this.connect({ type: 'player.resume', code: this.code, token: this.token });
  }

  send(message) {
    this.socket.send(JSON.stringify(message));
  }

  play(game) {
    if (!game) return;
    if (game.sequence) this.sequence = game.sequence;
    // Nos jogos com várias jogadas por etapa, cada jogada muda a mão ou as tentativas.
    const moves = [
      game.hand?.length,
      game.canPass,
      game.yourTries?.length,
      game.step,
      game.cards?.map((card) => card.face),
      game.boards?.find((board) => board.players?.includes(this.room.you))?.moves,
      this.hand(game)?.cards?.length,
    ];
    const step = [this.room.selectedGame, game.phase, game.round, game.turn, ...moves].join('-');
    if (this.answered === step) return;
    const action = this.actionFor(game);
    if (!action) return;
    this.answered = step;
    // Na bomba, responde no ritmo de uma pessoa: o servidor derruba quem manda mensagens demais.
    const delay = ['bomb', 'boss', 'conquest', 'duel', 'tug'].includes(game.id)
      ? game.lockedMs + 300
      : 0;
    setTimeout(() => this.send({ type: 'game.action', action }), delay);
  }

  hand(game) {
    return game.hands?.find((hand) => hand.playerId === this.room.you);
  }

  actionFor(game) {
    const { you } = this.room;
    switch (`${game.id}-${game.phase}`) {
      case 'guess-answering':
        return { type: 'guess', value: 100 * (this.index + 1) };
      case 'tune-clue':
        return game.guideId === you ? { type: 'clue', text: 'dica bem comprida mesmo' } : null;
      case 'tune-guessing':
        if (game.guideId === you) return null;
        this.send({ type: 'game.action', action: { type: 'guess', value: 14 * this.index } });
        return { type: 'seen' };
      case 'boss-fighting':
        // Espera o primeiro ataque. Depois erra de propósito, para a luta acabar logo.
        if (game.round === 1 && game.step > 1 && !this.hasDefended) return null;
        return { type: 'choose', round: game.step, option: 0 };
      case 'boss-defending':
        this.hasDefended = true;
        return { type: 'choose', round: game.step, option: 0 };
      case 'tug-pulling':
        return { type: 'choose', round: game.step, option: this.index % 4 };
      case 'duel-betting':
        if (this.waits || game.duelists.includes(you)) return null;
        return { type: 'choose', round: game.round, option: this.index % 2 };
      case 'duel-playing':
        return game.challenge && { type: 'choose', round: game.step, option: this.index % 4 };
      case 'rps-choosing':
        if (this.waits || !game.pairs.some((pair) => pair.players.includes(you))) return null;
        return { type: 'choose', round: game.step, option: this.index % 3 };
      case 'tycoon-choosing':
        return this.waits ? null : { type: 'choose', round: game.step, option: this.index % 2 };
      case 'tycoon-buying':
        if (this.waits || !game.yourOffer) return null;
        return { type: 'choose', round: game.step, option: 1 };
      case 'auction-bidding':
        if (this.waits) return null;
        return { type: 'choose', round: game.round, option: 10 * (1 + Math.floor(this.index / 2)) };
      case 'detective-choosing':
        if (this.waits || game.yourChoice !== null) return null;
        return { type: 'choose', round: game.step, option: this.index % 3 };
      case 'treasure-searching': {
        if (this.waits) return null;
        const option = game.terrain.findIndex(
          (kind, cell) => kind !== 3 && !game.dug.includes(cell),
        );
        return { type: 'choose', round: game.step, option };
      }
      case 'domino-playing': {
        const index = game.yourHand.findIndex((tile) => tile.left || tile.right);
        if (this.waits || game.turn !== you || index < 0) return null;
        const side = game.yourHand[index].left ? 0 : 1;
        return { type: 'choose', round: game.step, option: index * 2 + side };
      }
      case 'race-choosing':
        return this.waits
          ? null
          : { type: 'choose', round: game.step, option: 1 + (this.index % 6) };
      case 'sumo-planning':
        if (this.waits || !game.alive.includes(you)) return null;
        return {
          type: 'combo',
          round: game.step,
          values: [this.index % 4, (this.index + 1) % 4, this.index % 5],
        };
      case 'fleet-aiming': {
        if (this.waits) return null;
        const team = game.sides[1].includes(you) ? 1 : 0;
        const shot = game.seas[1 - team].shots.map((item) => item.cell);
        const free = Array.from({ length: 48 }, (_, cell) => cell).filter(
          (cell) => !shot.includes(cell),
        );
        // Cada um do time mira em casas diferentes.
        const seat = game.sides[team].indexOf(you);
        const aims = Array.from({ length: game.yourShots }, (_, shotIndex) => ({
          type: 'choose',
          round: game.step,
          option: free[seat + shotIndex * game.sides[team].length],
        }));
        for (const aim of aims.slice(1)) this.send({ type: 'game.action', action: aim });
        return aims[0];
      }
      case 'conquest-playing':
        if (this.waits) return null;
        return { type: 'choose', round: game.step, option: game.targets[0] ?? this.index % 4 };
      case 'four-playing': {
        const board = game.boards.find((item) => item.players.includes(you));
        if (this.waits || !board || board.result !== null) return null;
        if (board.players[board.turn] !== you) return null;
        const open = [0, 1, 2, 3, 4, 5, 6].filter((column) => !board.cells[column]);
        return {
          type: 'choose',
          round: board.moves,
          option: open.includes(this.index % 7) ? this.index % 7 : open[0],
        };
      }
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
      case 'choice-answering':
        if (game.authorId === you || this.waits) return null;
        return {
          type: 'choose',
          round: game.round,
          option: this.index % game.options.length,
          bet: game.gameId === 'truth' ? this.index % 3 : undefined,
        };
      case 'lastcard-playing': {
        if (game.turn !== you) return null;
        const card = game.hand.find((item) => item.playable);
        if (card) return { type: 'card.play', cardId: card.id, color: this.index % 4 };
        return { type: game.canDraw ? 'card.draw' : 'card.pass' };
      }
      case 'blackjack-playing':
        return { type: this.hand(game).total < 17 ? 'hit' : 'stand' };
      case 'sequence-input':
        return { type: 'sequence', values: this.index % 2 ? this.sequence : [] };
      case 'draw-drawing':
        if (game.artistId !== you) return { type: 'word', word: `palpite comprido ${this.index}` };
        return {
          type: 'stroke',
          round: game.round,
          isNew: true,
          stroke: { color: 1, wide: true, points: [200, 200, 800, 500, 200, 500] },
        };
      case 'friends-writing':
        return {
          type: 'about',
          question: `Qual destas coisas ${BOTS[this.index]} levaria para uma ilha bem deserta?`,
          right: 'Um violão velho e cordas',
          wrong: ['Uma caixa de chocolates', 'Um livro de mil páginas'],
        };
      case 'bluff-writing':
        return { type: 'lie', text: `mentira bem comprida demais ${this.index}` };
      case 'bluff-voting':
        return {
          type: 'choose',
          round: game.round,
          option: (game.yourOption + 1) % game.options.length,
        };
      case 'memory-playing': {
        if (game.turn !== you) return null;
        const hidden = game.cards.flatMap((card, index) => (card.face ? [] : [index]));
        return { type: 'flip', card: hidden[Math.floor(Math.random() * hidden.length)] };
      }
      case 'taps-go':
        return { type: 'taps', round: game.round, count: 10 + this.index };
      case 'bomb-playing':
        if (game.holder !== you) return null;
        return { type: 'choose', round: game.step, option: 0 };
      case 'word-answering':
        if (this.waits) return null;
        return { type: 'word', word: WORDS[this.index % WORDS.length] };
    }
    return null;
  }
}

/** Alguém da plateia: não joga. */
class Guest extends Bot {
  play() {}
}

const problems = [];
let bots = [];
const secrets = () => bots.map((bot) => ({ id: bot.room.you, ...bot.room.game?.secret }));
const secretWord = () => secrets().find((secret) => secret.word)?.word;
/** Se nenhum simulado é o impostor, é o celular, que entrou primeiro. */
const impostorId = () => secrets().find((secret) => secret.impostor)?.id ?? 'p1';

const stateFolder = await mkdtemp(join(tmpdir(), 'muvuki-state-'));
const RELEASE = 'v0.123';
const startServer = async () => {
  const child = spawn(process.execPath, ['../backend/src/main.ts'], {
    env: {
      ...process.env,
      PORT: String(PORT),
      CLIENT_DIR: '../dist',
      STATE_FILE: join(stateFolder, 'rooms.json'),
      RELEASE,
    },
  });
  child.stderr.pipe(process.stderr);
  await waitForOutput(child, child.stdout, /listening/);
  return child;
};
let server;
const pages = [];
try {
  server = await startServer();
  const tv = await openBrowser({
    name: 'tv',
    binary: join(chromium68, 'chrome-linux/chrome'),
    env: libraries,
    // Som só depois de um toque, como nos navegadores mais novos.
    args: [
      '--window-size=1920,1080',
      '--autoplay-policy=document-user-activation-required',
      '--disable-features=AutoplayIgnoreWebAudio',
    ],
    headless: !shots,
  });
  pages.push(tv);
  await tv.send('Emulation.setDeviceMetricsOverride', TV);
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
  const checkedPanels = new Set();
  const checkedControls = new Set();
  /** Espera a etapa na TV e confere se tudo cabe nas duas telas. */
  const stage = async (name, timeout, phoneName = name) => {
    await tv.waitFor(`!!document.querySelector('[data-stage="${name}"]')`, timeout);
    // Nas capturas, espera as animações de entrada.
    await sleep(shots ? 900 : 150);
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
    for (const [screenWidth, screenHeight] of TV_SCREENS) {
      await tv.send('Emulation.setDeviceMetricsOverride', {
        ...TV,
        width: screenWidth,
        height: screenHeight,
      });
      await tv.waitFor(`innerWidth === ${screenWidth} && innerHeight === ${screenHeight}`);
      const [height, width] = await tv.evaluate(
        '[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]',
      );
      if (height > 1 || width > 1)
        problems.push(
          `tv ${screenWidth}x${screenHeight} overflows on ${name}: ${height}px, ${width}px`,
        );
    }
    // Os outros aparelhos, uma vez por etapa.
    const resize = async (page, base, [width, height]) => {
      await page.send('Emulation.setDeviceMetricsOverride', { ...base, width, height });
      // No celular, `innerWidth` cresce junto com o que passa da tela: vale o tamanho do aparelho.
      const source = base.mobile ? 'screen.width' : 'innerWidth';
      await page.waitFor(`${source} === ${width}`);
      await sleep(60);
      return page.evaluate(
        `[document.documentElement.scrollHeight - ${height}, document.documentElement.scrollWidth - ${width}]`,
      );
    };
    const panels = checkedPanels.has(name) ? [] : [...PANELS, [TV.width, TV.height]];
    checkedPanels.add(name);
    // Gravar demora: nas etapas curtas, só mede.
    const saves = devices && !/^(sequence|reflex|taps|memory|bomb)/.test(name);
    for (const size of panels) {
      const [height, width] = await resize(tv, TV, size);
      const isPortrait = size[1] > size[0];
      if (width > 1 || (height > 1 && !isPortrait))
        problems.push(`panel ${size.join('x')} overflows on ${name}: ${height}px, ${width}px`);
      if (saves && size[0] !== TV.width)
        await tv.screenshot(join(shots, `device-${name}-tv-${size.join('x')}.png`));
    }
    // Antes de entrar na sala, o celular está em branco.
    if (!bots.length || checkedControls.has(phoneName)) return;
    checkedControls.add(phoneName);
    for (const size of CONTROLS) {
      const [, width] = await resize(phone, PHONE, size);
      if (width > 1)
        problems.push(`control ${size.join('x')} overflows on ${phoneName}: ${width}px`);
      // No lobby, o que interessa é a grade de jogos, mais para baixo.
      if (saves && name === 'lobby')
        await phone.evaluate(`document.querySelector('.catalog')?.scrollIntoView()`);
      if (saves && size[0] !== PHONE.width)
        await phone.screenshot(join(shots, `device-${phoneName}-phone-${size.join('x')}.png`));
    }
  };
  const button = (text) =>
    `[...document.querySelectorAll('button')].find((item) => !item.disabled && item.innerText.includes(${JSON.stringify(text)}))`;
  const tap = async (text) => {
    // Acha e toca de uma vez: a tela pode mudar entre um passo e outro.
    await phone.waitFor(
      `(() => { const item = ${button(text)}; item?.click(); return !!item; })()`,
    );
  };
  const type = async (field, value) => {
    await phone.waitFor(`!!document.querySelector('input[name="${field}"]')`);
    await phone.evaluate(`(() => {
      const input = document.querySelector('input[name="${field}"]');
      input.value = ${JSON.stringify(value)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  };
  const play = async (id) => {
    await tap(t.games[id].name);
    for (const bot of bots) bot.send({ type: 'vote', choice: id });
    await tap(t.ready);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await stage('guide');
    await tap(t.gotIt);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
  };

  // Guarda a conexão da página, para o teste poder mostrar um estado montado.
  for (const page of pages) {
    await page.send('Page.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args);
          window.lastSocket = this;
        }
      };`,
    });
  }

  // Diagnóstico
  await tv.goto(`${ORIGIN}/compat`);
  const text = (id) =>
    `document.querySelector('[data-testid="${id}"]')?.textContent`.replace('?.', '.');
  await tv.waitFor(
    `!!document.querySelector('[data-testid="socket"]') && ${text('socket')} === 'ok'`,
  );
  assert((await tv.evaluate(text('engine'))) === '68', 'the TV check must run on Chromium 68');

  // Entrada: a tela lembra o último idioma. O celular começa em outro, e vale o da sala.
  const other = LANGUAGES.find((item) => item !== language);
  await tv.evaluate(`localStorage.setItem('muvuki.language', '${language}')`);
  await tv.goto(`${ORIGIN}/`);
  await stage('home');
  await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.slogan)})`);
  // O fundo já toca na tela inicial, para a TV não apagar antes de alguém criar a sala.
  await tv.waitFor(`document.documentElement.dataset.awake === 'video'`);
  await tv.waitFor(`document.querySelector('.awake-video').currentTime > 0.5`);
  await stage('home');
  await tv.evaluate(`document.querySelector('[data-testid="create"]').click()`);
  await stage('lobby');
  // Mostruário: todas as páginas passam sozinhas e cabem na tela
  for (const { id } of CHOICES.filter((_, index) => index % 4 === 0)) {
    await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.games[id].name)})`);
    await stage('lobby');
  }
  const code = await tv.evaluate(`${text('code')}.trim()`);
  // O QR Code pode ser de outra sala: vale o código digitado, e a URL passa a ser o dele.
  const wrongCode = code === 'ABCDE' ? 'EDCBA' : 'ABCDE';
  await phone.goto(`${ORIGIN}/play/${wrongCode}`);
  await phone.evaluate(`localStorage.setItem('muvuki.language', '${other}')`);
  await phone.goto(`${ORIGIN}/play/${wrongCode}`);
  // Abaixo de 16 px, o Safari do iPhone dá zoom ao focar o campo.
  for (const width of [320, 375, 390, 430, 360]) {
    await phone.send('Emulation.setDeviceMetricsOverride', { ...PHONE, width });
    await phone.waitFor(`innerWidth === ${width} && !!document.querySelector('input')`);
    const size = await phone.evaluate(
      `Math.min(...[...document.querySelectorAll('input')].map((input) => parseFloat(getComputedStyle(input).fontSize)))`,
    );
    assert(size >= 16, `input font is ${size}px at width ${width}: iPhone would zoom in`);
  }
  await type('code', code);
  await type('name', 'Ana');
  await phone.waitFor(
    `document.querySelectorAll('.avatar img').length === ${AVATARS.length} && [...document.images].every((image) => image.naturalWidth)`,
  );
  // O avatar mais parecido com os robôs da sala: os dois têm de ser diferentes.
  await phone.evaluate(`document.querySelector('.avatar img[src="avatars/robot.svg"]').click()`);
  if (shots) await phone.screenshot(join(shots, '00-join-phone.png'));
  await tap(MESSAGES[other].join);
  await phone.waitFor(`!!document.querySelector('app-lobby')`);
  await phone.waitFor(`location.pathname === '/play/${code}'`);
  // Dois robôs completam a sala e dão o lugar quando ela enche de gente.
  await phone.evaluate(`document.querySelector('details').open = true`);
  for (const level of [0, 2]) {
    await phone.waitFor(`document.querySelectorAll('.robots .option:not(:disabled)').length === 3`);
    await phone.evaluate(`document.querySelectorAll('.robots .option')[${level}].click()`);
    await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.robotLevels[level])})`);
  }
  await tv.waitFor(
    `document.querySelectorAll('.players .robot img[src="avatars/bot.svg"]').length === 2`,
  );
  await stage('lobby');
  bots = BOTS.map((_, index) => new Bot(code, index));
  if (!isFull) {
    // Sobra lugar, e os robôs ficam: o dono tira os dois.
    await tv.waitFor(
      `document.querySelectorAll('app-lobby .players mv-player').length === ${PLAYERS + 2}`,
    );
    for (const { id, robot } of bots[0].room.players)
      if (robot !== null)
        await phone.evaluate(`window.lastSocket.send('{"type":"host.kick","playerId":"${id}"}')`);
  }
  await tv.waitFor(
    `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
  );
  await stage('lobby');

  // O dono troca o idioma e as duas telas mudam juntas. Termina no idioma da partida.
  for (const next of [...LANGUAGES.filter((item) => item !== language), language]) {
    await phone.evaluate(`document.querySelector('.language[lang="${next}"]').click()`);
    for (const [page, text] of [
      [tv, MESSAGES[next].gamesTitle],
      [phone, MESSAGES[next].voteTitle],
    ]) {
      await page.waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`);
      await page.waitFor(`document.documentElement.lang === '${MESSAGES[next].locale}'`);
    }
    await stage('lobby');
  }

  const endGame = async () => {
    // A confirmação some quando a etapa muda: nesse caso, começa de novo.
    await phone.waitFor(
      `(() => { const sure = ${button(t.endGameConfirm)}; (sure ?? ${button(t.endGame)})?.click(); return !!sure; })()`,
    );
    await stage('lobby');
  };

  /** Mostra um estado montado, até a sala mudar de verdade. */
  const show = (page, room) =>
    page.evaluate(
      `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room }))} }))`,
    );

  // Tela acesa: Wake Lock no celular e vídeo na TV, cujo navegador não tem o recurso
  await tv.waitFor(`document.documentElement.dataset.awake === 'video'`);
  await tv.waitFor(`document.querySelector('.awake-video').currentTime > 0.5`);
  assert(
    (await tv.evaluate('getComputedStyle(document.body).backgroundColor')) === 'rgba(0, 0, 0, 0)',
    'the page background must not cover the video',
  );
  await phone.waitFor(`!!document.documentElement.dataset.awake`);
  // Se a TV parar o vídeo, ele volta sozinho.
  await tv.evaluate(`document.querySelector('.awake-video').pause()`);
  await tv.waitFor(`!document.querySelector('.awake-video').paused`, 15_000);

  // Som: só na TV, com a música do cenário, e só o dono desliga
  const music = `document.documentElement.dataset.music`;
  const option = `[...document.querySelectorAll('.switch')].find((item) => item.textContent.includes(${JSON.stringify(t.options.music)}))`;
  // O navegador só libera o som depois de um toque de verdade: até lá, a TV avisa.
  await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.soundHint)})`);
  for (const type of ['mousePressed', 'mouseReleased'])
    await tv.send('Input.dispatchMouseEvent', { type, x: 1, y: 1, button: 'left', clickCount: 1 });
  await tv.waitFor(`${music} === 'lobby'`, 15_000);
  await tv.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.soundHint)})`);
  assert(!(await phone.evaluate(music)), 'the phone must stay silent');
  await phone.evaluate(`${option}.click()`);
  await tv.waitFor(`!${music}`);
  await phone.evaluate(`${option}.click()`);
  await tv.waitFor(`${music} === 'lobby'`, 15_000);

  // Times: o dono liga, cada um escolhe o seu, e as cores aparecem nas duas telas
  const teams = `[...document.querySelectorAll('.switch')].find((item) => item.textContent.includes(${JSON.stringify(t.options.teams)}))`;
  await phone.evaluate(`${teams}.click()`);
  await phone.waitFor(`document.querySelectorAll('.team mv-player').length === ${PLAYERS}`);
  await phone.evaluate(
    `[...document.querySelectorAll('.game.team')].find((item) => item.getAttribute('aria-pressed') === 'false').click()`,
  );
  await phone.waitFor(
    `document.querySelectorAll('.game.team')[1].querySelectorAll('mv-player').length === ${PLAYERS / 2 + 1}`,
  );
  await tv.waitFor(`document.querySelectorAll('.chip.team').length >= ${PLAYERS}`);
  await stage('lobby');
  await phone.evaluate(`${teams}.click()`);
  await tv.waitFor(`!document.querySelector('.chip.team')`);

  // Reações: aparecem só na TV e somem sozinhas
  await phone.evaluate(`document.querySelector('app-reaction-bar button').click()`);
  for (const bot of bots) bot.send({ type: 'react', reaction: REACTIONS[bot.index % 6] });
  await tv.waitFor(`document.querySelectorAll('app-reactions img').length === ${PLAYERS} * 2`);
  await stage('lobby');
  await tv.waitFor(`!document.querySelector('app-reactions div')`);

  // Jogos votados ficam fixos na TV: primeiro dois, depois um para cada jogador
  const pinned = async (ids) => {
    await tap(t.games[ids[0]].name);
    bots.forEach((bot, index) => bot.send({ type: 'vote', choice: ids[(index + 1) % ids.length] }));
    const names = JSON.stringify(ids.map((id) => t.games[id].name));
    const shown = `${names}.every((name) => [...document.querySelectorAll('.game-name')].slice(0, ${ids.length}).some((item) => item.innerText.trim() === name))`;
    await tv.waitFor(shown);
    await stage('lobby');
    // Passa uma troca de página do mostruário.
    await sleep(5_200);
    assert(await tv.evaluate(shown), 'the voted games must stay on the TV');
  };
  await pinned(['quiz', 'rather']);
  await pinned(
    [
      'quiz',
      'truth',
      'rather',
      'word',
      'bomb',
      'odd',
      'lastcard',
      'taps',
      'memory',
      'draw',
      'friends',
      'bluff',
    ].slice(0, PLAYERS),
  );

  // Quase todos prontos: a contagem aparece nas duas telas e some se alguém desiste
  for (const bot of bots) bot.send({ type: 'ready', ready: true });
  for (const page of pages)
    await page.waitFor(`document.body.innerText.includes(${JSON.stringify(t.startsIn)})`);
  await stage('lobby');
  // Com três quartos ou menos prontos, a contagem para.
  for (const bot of bots.slice(0, Math.ceil(PLAYERS / 4)))
    bot.send({ type: 'ready', ready: false });
  await tv.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.startsIn)})`);
  for (const bot of bots) bot.send({ type: 'ready', ready: false });

  // Jogo aleatório: sorteia um e mostra o guia dele
  const voteAll = async (choice) => {
    await tap(t.games[choice].name);
    for (const bot of bots) bot.send({ type: 'vote', choice });
    await tap(t.ready);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
  };
  await voteAll('random');
  await stage('guide');
  await tv.waitFor(`${music} === 'guide'`, 15_000);
  // Quem cai aparece com o tempo que falta para perder a vaga, e some ao voltar.
  const lost = [bots[5], bots[6]];
  for (const bot of lost) bot.socket.terminate();
  await tv.waitFor(`document.querySelectorAll('mv-offline-players mv-elapsed').length === 2`);
  await tv.waitFor(`/1:5\\d/.test(document.querySelector('mv-offline-players').innerText)`);
  await stage('guide');
  await tap(t.back);
  await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.leavesIn)})`);
  await stage('lobby');
  for (const bot of lost) bot.resume();
  await tv.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.leavesIn)})`);

  // Torneio: sete jogos sorteados, guia do primeiro e volta ao salão
  await voteAll('tournament');
  await stage('lineup');
  await tap(t.gameCount(7));
  await tv.waitFor(`document.querySelectorAll('.lineup li').length === 7`);
  await stage('lineup');
  await tap(t.ready);
  for (const bot of bots) bot.send({ type: 'ready', ready: true });
  await stage('guide');
  await tv.waitFor(
    `document.body.innerText.includes(${JSON.stringify(t.tournamentProgress(1, 7))})`,
  );
  await tap(t.endTournament);
  await stage('lobby');

  // Chefão: a cor do ataque só aparece na TV
  await play('boss');
  await stage('boss-fighting');
  await phone.evaluate(`document.querySelector('.options .option').click()`);
  await stage('boss-defending', 30_000);
  const attack = await tv.evaluate(`document.querySelector('.attack strong').innerText.trim()`);
  assert(attack, 'the TV must show the color of the attack');
  assert(
    bots.every((bot) => bot.room.game.attackColor === null),
    'the attack leaked to a phone',
  );
  await phone.evaluate(`document.querySelector('mv-color-pads .pad')?.click()`);
  await stage('boss-reveal', 60_000);
  await endGame();

  const showOnPhone = (room) => show(phone, room);
  // Plateia: quem chega com a sala cheia assiste e aposta. O celular mostra a tela dela com o estado recebido.
  const guest = isFull ? new Guest(code, BOTS.length) : null;
  if (guest) {
    await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(`${t.audience} 1`)})`);
    await showOnPhone(guest.room);
    await phone.waitFor(`!!document.querySelector('app-audience')`);
    await stage('lobby', undefined, 'audience');
  }
  // Qualquer mudança na sala devolve ao celular a tela dele.
  const restorePhone = async () => {
    bots[0].send({ type: 'vote', choice: 'tug' });
    guest?.send({ type: 'ready', ready: false });
    await phone.waitFor(`!document.querySelector('app-audience')`);
  };
  if (guest) await restorePhone();

  // Cabo de Guerra, com a aposta da plateia no guia
  await tap(t.games.tug.name);
  for (const bot of bots) bot.send({ type: 'vote', choice: 'tug' });
  await tap(t.ready);
  for (const bot of bots) bot.send({ type: 'ready', ready: true });
  await stage('guide');
  if (guest) {
    guest.send({ type: 'audience.pick', playerId: 'p1' });
    await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(t.audienceBets(1, 1))})`);
    await showOnPhone(guest.room);
    await phone.waitFor(`document.querySelectorAll('app-audience .option').length === ${PLAYERS}`);
    await stage('guide', undefined, 'audience-bets');
    await restorePhone();
  }
  await tap(t.gotIt);
  for (const bot of bots) bot.send({ type: 'ready', ready: true });
  await stage('tug-pulling');
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('.options .option:not(:disabled)')?.click(), 400)`,
  );
  await stage('tug-reveal', 60_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();
  if (guest) {
    guest.send({ type: 'player.leave' });
    await tv.waitFor(`!document.body.innerText.includes(${JSON.stringify(`${t.audience} 1`)})`);
  }

  // Fuga: as pistas ficam só nos celulares. O teste passa por todos os cadeados chutando as opções.
  await play('escape');
  await stage('escape-searching');
  assert(!(await tv.evaluate(`!!document.querySelector('.clue')`)), 'a clue leaked to the TV');
  const escape = () => bots[0].room.game;
  const { game: escapeGame } = bots[0].room;
  // Cada tipo de cadeado, com o texto mais comprido possível em cada tela.
  for (const lock of [
    { kind: 'code' },
    { kind: 'order', symbols: [1, 2, 3, 4] },
    { kind: 'sum', symbols: [5, 6, 7] },
    {
      kind: 'doors',
      doors: Array.from({ length: 8 }, (_, index) => ({ ink: index % 4, symbol: index % 8 })),
    },
  ]) {
    const values = { code: [1, 2, 3, 4], order: [0, 1, 2, 3], sum: [4, 2], doors: [7] }[lock.kind];
    const clues = {
      code: [
        { kind: 'digit', position: 0, value: 4 },
        { kind: 'step', position: 1, delta: -3 },
      ],
      order: [
        { kind: 'first', symbol: 1 },
        { kind: 'after', symbol: 2, previous: 1 },
      ],
      sum: [{ kind: 'worth', symbol: 5, value: 27 }],
      doors: [
        { kind: 'notInk', ink: 0 },
        { kind: 'notSymbol', symbol: 3 },
      ],
    }[lock.kind];
    const lastTry = { playerId: bots[6].room.you, values };
    for (const [page, you] of [
      [tv, null],
      [phone, 'p1'],
    ])
      await page.evaluate(
        `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(
          JSON.stringify({
            type: 'state',
            room: {
              ...bots[0].room,
              you,
              game: { ...escapeGame, step: 90, lock, lastTry, clues: you ? clues : [] },
            },
          }),
        )} }))`,
      );
    await phone.waitFor(`document.querySelectorAll('.clue').length === ${clues.length}`);
    await stage('escape-searching', undefined, `escape-${lock.kind}`);
  }
  // Erra até acabar o tempo.
  while (escape().phase === 'searching') {
    const { step, lock } = escape();
    const values = { code: [0, 0, 0, 0], order: [0, 0, 0, 0], sum: [0, 0], doors: [0] }[lock.kind];
    bots[1].send({ type: 'game.action', action: { type: 'combo', round: step, values } });
    await sleep(150);
  }
  await stage('escape-reveal');
  await endGame();

  // Labirinto: cada um só anda nas direções dele, e juntos acham a saída
  await play('maze');
  await stage('maze-playing');
  const maze = () => bots[0].room.game;
  const mazeSteps = (width) => [-width, 1, width, -1];
  while (maze().phase === 'playing') {
    const { cells, width, position, exit, holders, round } = maze();
    // Da saída para trás: cada casa guarda a direção que leva até ela.
    const way = new Map([[exit, null]]);
    for (const cell of way.keys())
      mazeSteps(width).forEach((step, side) => {
        const from = cell + step;
        if (cells[cell] & (1 << side) && !way.has(from)) way.set(from, (side + 2) % 4);
      });
    const option = way.get(position);
    const walker = bots.find((bot) => holders[option].includes(bot.room.you));
    if (walker) walker.send({ type: 'game.action', action: { type: 'choose', round, option } });
    else await phone.evaluate(`document.querySelector('.cross .to${option}').click()`);
    await sleep(130);
  }
  await stage('maze-reveal');
  await endGame();

  // Sem Palavras: os números ficam só nos celulares. Alguém joga cedo demais, e o resto acaba junto.
  await play('silent');
  await stage('silent-playing');
  assert(
    (await tv.evaluate(`document.querySelectorAll('.card').length`)) === 0,
    'a number leaked to the TV',
  );
  const numbers = [
    ...bots.map((bot) => ({ bot, value: bot.room.game.yourCards[0] })),
    {
      bot: null,
      value: Number(await phone.evaluate(`document.querySelector('.play-card strong').innerText`)),
    },
  ].sort((a, b) => a.value - b.value);
  for (const { bot, value } of numbers.slice(-2)) {
    if (bot) bot.send({ type: 'game.action', action: { type: 'choose', round: 1, option: value } });
    else await phone.evaluate(`document.querySelector('.play-card').click()`);
    if (value === numbers.at(-1).value) break;
    await tv.waitFor(`document.querySelectorAll('.card').length === 1`);
    await stage('silent-playing');
    // A mão mais cheia e a pilha inteira, como no fim do jogo.
    const { game } = bots[0].room;
    const pile = game.players.slice(0, 6).map((playerId, i) => ({ playerId, value: 100 - i }));
    const room = { ...bots[0].room, game: { ...game, round: 4, pile } };
    await show(tv, { ...room, you: null });
    await show(phone, { ...room, you: 'p1', game: { ...room.game, yourCards: [97, 98, 99, 100] } });
    await phone.waitFor(`!!document.querySelector('.rest')`);
    await stage('silent-playing', undefined, 'silent-full');
    // O celular volta para a mão de verdade.
    const last = numbers.at(-1);
    const yourCards = last.bot ? [] : [last.value];
    await show(phone, { ...bots[0].room, you: 'p1', game: { ...game, yourCards } });
  }
  await stage('silent-reveal');
  await endGame();

  // Quatro em Linha: todas as duplas ao mesmo tempo
  for (const bot of bots) bot.waits = true;
  await play('four');
  await stage('four-playing');
  for (const bot of bots) {
    bot.waits = false;
    bot.play(bot.room.game);
  }
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('mv-four-board button:not(:disabled)')?.click(), 300)`,
  );
  await stage('four-reveal', 90_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Conquista: quem acerta escolhe uma casa do mapa
  await play('conquest');
  await stage('conquest-playing');
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('.options .option:not(:disabled)')?.click(), 400)`,
  );
  await phone.waitFor(`!!document.querySelector('mv-territory .target')`, 60_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await stage('conquest-playing', undefined, 'conquest-map');
  await phone.evaluate(`document.querySelector('mv-territory .target').click()`);
  await phone.waitFor(`!document.querySelector('mv-territory')`);
  // Ninguém mais joga: a última jogada a caminho não pode trocar o estado montado.
  for (const bot of bots) bot.waits = true;
  await sleep(500 + Math.max(...bots.map((bot) => bot.room.game.lockedMs)));
  for (const [page, you] of [
    [tv, null],
    [phone, 'p1'],
  ])
    await show(page, {
      ...bots[0].room,
      you,
      game: { ...bots[0].room.game, phase: 'reveal', winner: 1, challenge: null, targets: [] },
    });
  await stage('conquest-reveal');
  for (const bot of bots) bot.waits = false;
  await endGame();

  const act = (bot, action) => bot.send({ type: 'game.action', action });
  const hold = (waits) => {
    for (const bot of bots) {
      bot.waits = waits;
      if (!waits) bot.play(bot.room.game);
    }
  };
  /** O mesmo estado nas duas telas, com o que só o celular recebe. */
  const showBoth = async (game, yours) => {
    await show(tv, { ...bots[0].room, you: null, game });
    await show(phone, { ...bots[0].room, you: 'p1', game: { ...game, ...yours } });
  };

  // Duelo: o celular aposta ou duela, conforme o sorteio. As outras telas vêm de estados montados.
  if (PLAYERS > 2) {
    hold(true);
    await play('duel');
    await stage('duel-betting');
    const { game: duel } = bots[0].room;
    const rivals = duel.players.filter((id) => id !== 'p1');
    await showBoth({ ...duel, duelists: [rivals[0], rivals[1]] });
    await phone.waitFor(`document.querySelectorAll('.stack .option').length === 2`);
    await stage('duel-betting', undefined, 'duel-bet');
    const bets = rivals.slice(2).map((playerId, i) => ({ playerId, on: i % 2 }));
    await showBoth({
      ...duel,
      phase: 'playing',
      duelists: [rivals[0], rivals[1]],
      bets,
      hits: [3, 4],
    });
    await stage('duel-playing', undefined, 'duel-watch');
    await showBoth({ ...duel, phase: 'reveal', bets, hits: [3, 5], winner: 1, streak: 3 });
    await stage('duel-reveal');
    hold(false);
    await endGame();
  }

  // Pedra, Papel e Tesoura: até sobrar um
  hold(true);
  await play('rps');
  await stage('rps-choosing');
  hold(false);
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('.hands .option:not(:disabled):nth-child(' + (1 + Math.floor(Math.random() * 3)) + ')')?.click(), 300)`,
  );
  await stage('rps-showing');
  await phone.evaluate('clearInterval(window.autoplay)');
  // Na jogada seguinte ninguém escolhe, e nada troca o estado montado.
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase !== 'choosing') await sleep(50);
  const { game: rps } = bots[0].room;
  const [champion, ...fans] = rps.players;
  await showBoth({ ...rps, phase: 'reveal', champion, crews: [{ playerId: champion, fans }] });
  await stage('rps-reveal');
  for (const bot of bots) bot.waits = false;
  await endGame();

  // Espiões: só os capitães recebem as cores
  if (PLAYERS > 3) {
    await play('spies');
    await stage('spies-clue');
    assert(
      !(await tv.evaluate(`!!document.querySelector('.owner-bomb')`)),
      'the colors leaked to the TV',
    );
    const spies = () => bots[0].room.game;
    const words = spies().words.map((word, i) => ({
      ...word,
      text: i % 3 ? word.text : 'Montanha-russa',
      owner: [0, 1, 'neutral', 'bomb'][i % 4],
    }));
    const [first, second] = spies().sides;
    const mates = first.includes('p1') ? first : second;
    const turn = first.includes('p1') ? 0 : 1;
    const other = mates.find((id) => id !== 'p1');
    const captainsWith = (id) => (turn ? [first[0], id] : [id, second[0]]);
    // Quem empresta o estado pode ser um capitão: as cores saem.
    const hidden = words.map((word) => ({ ...word, owner: null }));
    const clueView = { ...spies(), turn, captains: captainsWith('p1'), words: hidden };
    await showBoth(clueView, { words });
    await phone.waitFor(`!!document.querySelector('.counts')`);
    await stage('spies-clue', undefined, 'spies-captain');
    const votes = mates.map((playerId, i) => ({ playerId, option: i < 5 ? 0 : 16 }));
    await showBoth({
      ...spies(),
      phase: 'guessing',
      turn,
      captains: captainsWith(other),
      clue: { text: 'brinquedo bem alto', count: 3 },
      tries: 3,
      votes,
      words: words.map((word, i) => ({
        ...word,
        opened: i > 11,
        owner: i > 11 ? word.owner : null,
      })),
    });
    await phone.waitFor(`!!document.querySelector('.word:not(:disabled)')`);
    await stage('spies-guessing');
    await showBoth({ ...spies(), phase: 'reveal', words, winner: 1 });
    await stage('spies-reveal');
    await endGame();
  }

  // Pane na Nave: cada um lê a sua ordem, e o dono da peça cumpre
  await play('ship');
  await stage('ship-playing');
  assert(!(await tv.evaluate(`!!document.querySelector('.order')`)), 'an order leaked to the TV');
  const ship = () => bots[0].room.game;
  /** Os bots cumprem o que está no painel deles, até o setor acabar. */
  const started = Date.now();
  while (ship().phase === 'playing' && Date.now() - started < 60_000) {
    const { round } = ship();
    const order = bots.map((bot) => bot.room.game.order).filter(Boolean);
    const phoneOrder = await phone.evaluate(
      `document.querySelector('.order strong')?.innerText ?? ''`,
    );
    for (const bot of bots)
      bot.room.game.controls.forEach((control, index) => {
        const asked = order.find((item) => item.name === control.name);
        const level = [1, 2, 3, 4].find((item) => phoneOrder === t.shipSet(control.name, item));
        const isAsked = asked || level || phoneOrder === t.shipPress(control.name);
        if (!isAsked) return;
        const value = asked?.value ?? level ?? 0;
        if (value && value === control.value) return;
        act(bot, { type: 'choose', round, option: index * 10 + value });
      });
    await sleep(200);
  }
  await stage('ship-reveal');
  await showBoth({ ...ship(), hull: 0, won: false });
  await stage('ship-reveal', undefined, 'ship-lost');
  await endGame();

  // Dominó: a mesa na TV e a mão no celular
  hold(true);
  await play('domino');
  await stage('domino-playing');
  assert(
    !(await tv.evaluate(`!!document.querySelector('.hand')`)),
    'the hand of someone leaked to the TV',
  );
  const domino = bots[0].room.game;
  /** Uma fila que encaixa, com o maior tamanho possível. */
  const chain = Array.from({ length: PLAYERS > 4 ? 55 : 28 }, (_, i) => {
    const pip = (n) => n % (PLAYERS > 4 ? 10 : 7);
    const lap = Math.floor(i / 10);
    return { a: pip(i * (lap + 1)), b: pip((i + 1) * (lap + 1)) };
  }).filter(
    (tile, i, all) =>
      all.findIndex(
        (other) =>
          Math.min(other.a, other.b) === Math.min(tile.a, tile.b) &&
          Math.max(other.a, other.b) === Math.max(tile.a, tile.b),
      ) === i,
  );
  const hand = Array.from({ length: 13 }, (_, i) => ({
    a: i % 7,
    b: (i * 3) % 10,
    left: i % 3 === 0,
    right: i % 6 === 0,
  }));
  await showBoth(
    {
      ...domino,
      chain,
      turn: 'p1',
      pile: 12,
      events: domino.players
        .slice(0, 4)
        .map((playerId, i) => ({ playerId, drew: i, passed: i > 1 })),
    },
    { yourHand: hand },
  );
  await phone.waitFor(`document.querySelectorAll('.tile.fits').length === 5`);
  await stage('domino-playing', undefined, 'domino-full');
  await phone.evaluate(`document.querySelector('.tile.fits').click()`);
  await phone.waitFor(`document.querySelectorAll('.sides .option').length === 2`);
  await stage('domino-playing', undefined, 'domino-sides');
  await showBoth(
    { ...domino, chain, phase: 'reveal', winner: 'p1', blocked: true },
    { yourHand: [] },
  );
  await stage('domino-reveal');
  // A partida de verdade: o celular joga a primeira peça que serve.
  const { step: firstStep } = bots[0].room.game;
  await phone.evaluate(
    `window.autoplay = setInterval(() => (document.querySelector('.sides .option') ?? document.querySelector('.tile.fits'))?.click(), 200)`,
  );
  await show(phone, { ...bots[0].room, you: 'p1' });
  hold(false);
  while (bots[0].room.game.step < firstStep + PLAYERS + 1) await sleep(50);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Corrida Maluca: quem repete o número anda menos, e os bonecos andam na TV
  hold(true);
  await play('race');
  await stage('race-choosing');
  const position = `[...document.querySelectorAll('.token')].map((item) => item.style.transform).join()`;
  const atStart = await tv.evaluate(position);
  await phone.evaluate(`document.querySelector('.numbers .option:nth-child(5)').click()`);
  await phone.waitFor(`document.querySelectorAll('.numbers .option:disabled').length === 5`);
  assert(
    !(await tv.evaluate(`!!document.querySelector('.picks strong')`)),
    'a secret number leaked to the TV',
  );
  hold(false);
  await stage('race-moving');
  await tv.waitFor(`${position} !== ${JSON.stringify(atStart)}`);
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase !== 'choosing') await sleep(50);
  const { game: race } = bots[0].room;
  const crowdAt = (cell) =>
    race.players.map((playerId, i) => ({ playerId, cell: i % 3 ? cell : 27 }));
  await showBoth({ ...race, phase: 'reveal', frames: [crowdAt(26)], winners: ['p1'] });
  await stage('race-reveal');
  await endGame();

  // Sumô: três passos no celular, e a plataforma encolhe na TV
  await play('sumo');
  await stage('sumo-planning');
  await phone.evaluate(`document.querySelector('.to0').click()`);
  await phone.evaluate(`document.querySelector('.to1').click()`);
  await stage('sumo-planning', undefined, 'sumo-half');
  await phone.evaluate(`document.querySelector('.to4').click()`);
  await phone.waitFor(`!document.querySelector('.cross')`);
  hold(false);
  await stage('sumo-running');
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase === 'running') await sleep(50);
  const { game: sumo } = bots[0].room;
  await showBoth({ ...sumo, phase: 'planning', fallen: 0, falling: 1 });
  await stage('sumo-planning', undefined, 'sumo-falling');
  await showBoth({ ...sumo, phase: 'reveal', fallen: 1, falling: 2, winners: [sumo.players[0]] });
  await stage('sumo-reveal');
  await endGame();

  // Batalha Naval: a TV e o outro time não recebem os navios de pé
  await play('fleet');
  await stage('fleet-aiming');
  assert(
    !(await tv.evaluate(`!!document.querySelector('mv-sea .ship')`)),
    'a ship leaked to the TV',
  );
  assert(
    (await phone.evaluate(`document.querySelectorAll('mv-sea .ship').length`)) === 11,
    'the phone must see only its own ships',
  );
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('mv-sea button:not(:disabled):last-child, mv-sea button:not(:disabled)')?.click(), 150)`,
  );
  await phone.waitFor(`!document.querySelector('mv-sea button:not(:disabled)')`);
  await stage('fleet-aiming', undefined, 'fleet-aimed');
  hold(false);
  await stage('fleet-showing');
  await phone.evaluate('clearInterval(window.autoplay)');
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase !== 'aiming') await sleep(50);
  const { game: fleet } = bots[0].room;
  const wreck = [8, 9, 10, 11];
  const sea = {
    shots: [...wreck, 20, 30, 45].map((cell) => ({ cell, hit: cell < 21 })),
    ships: [
      { cells: wreck, sunk: true },
      { cells: [20, 28, 36], sunk: false },
    ],
    left: 3,
  };
  await showBoth({ ...fleet, phase: 'reveal', seas: [sea, sea], aims: [], winner: 1 });
  await stage('fleet-reveal');
  for (const bot of bots) bot.waits = false;
  await endGame();

  // Magnata: a cidade na TV, e o dinheiro de cada um no celular
  hold(true);
  await play('tycoon');
  await stage('tycoon-choosing');
  await phone.evaluate(`document.querySelector('.steps .option').click()`);
  await phone.waitFor(`document.querySelectorAll('.steps .option:disabled').length === 1`);
  hold(false);
  await stage('tycoon-moving');
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase === 'moving') await sleep(50);
  const { game: city } = bots[0].room;
  const tycoon = {
    ...city,
    cells: city.cells.map((cell, i) =>
      cell.kind === 'lot' && i % 4
        ? { ...cell, owner: city.players[i % PLAYERS], level: 1 + (i % 3) }
        : cell,
    ),
    rents: city.players.slice(1).map((from, i) => ({ from, to: city.players[i], amount: 120 })),
    fortunes: city.players.map((playerId, i) => ({ playerId, worth: 1_240 - i * 85 })),
  };
  await showBoth(
    { ...tycoon, phase: 'buying' },
    { yourOffer: { cell: 5, price: 80 }, yourMoney: 245, yourChange: -55 },
  );
  await phone.waitFor(`!!document.querySelector('.steps .right')`);
  await stage('tycoon-buying');
  await showBoth({ ...tycoon, phase: 'moving' }, { yourMoney: 305, yourChange: 60 });
  await stage('tycoon-moving', undefined, 'tycoon-rents');
  await showBoth({ ...tycoon, phase: 'reveal' }, { yourMoney: 305, yourChange: 0 });
  await stage('tycoon-reveal');
  await endGame();

  // Leilão: a pista e o lance são secretos até o fim
  await play('auction');
  await stage('auction-bidding');
  assert(!(await tv.evaluate(`!!document.querySelector('.secret')`)), 'a clue leaked to the TV');
  await phone.evaluate(`document.querySelector('.changes .option:last-child').click()`);
  await phone.waitFor(`document.querySelector('.bid').innerText.trim() === '25'`);
  await stage('auction-bidding', undefined, 'auction-bid');
  await tap(t.auctionBid(25));
  await phone.waitFor(`!document.querySelector('.bid')`);
  hold(false);
  await stage('auction-reveal');
  await endGame();

  // Detetive: cada um risca as próprias cartas, e a TV só mostra as salas
  hold(true);
  await play('detective');
  await stage('detective-choosing');
  assert((await phone.evaluate(`document.querySelectorAll('.known').length`)) === 3, 'three cards');
  await tap(t.detectiveAccuse);
  for (const column of [1, 2])
    await phone.evaluate(
      `document.querySelector('.column:nth-child(${column}) button:not(.known)').click()`,
    );
  await stage('detective-choosing', undefined, 'detective-accusing');
  await tap(t.detectiveCancel);
  await phone.evaluate(`document.querySelector('.rooms .option').click()`);
  await phone.waitFor(`!document.querySelector('.rooms')`);
  hold(false);
  await stage('detective-moving');
  for (const bot of bots) bot.waits = true;
  while (bots[0].room.game.phase === 'moving') await sleep(50);
  const { game: mansion } = bots[0].room;
  await showBoth({ ...mansion, wrong: mansion.players }, { yourChoice: null });
  await stage('detective-choosing', undefined, 'detective-wrong');
  await showBoth({ ...mansion, phase: 'reveal', solution: [5, 11, 13], winners: mansion.players });
  await stage('detective-reveal');
  await endGame();

  // Caça ao Tesouro: as pistas só nos celulares, e a casa mais votada é cavada
  await play('treasure');
  await stage('treasure-searching');
  assert(!(await tv.evaluate(`!!document.querySelector('.facts')`)), 'a clue leaked to the TV');
  const land = `[...document.querySelectorAll('mv-island button:not(:disabled)')]`;
  await phone.evaluate(`${land}[0].click()`);
  await phone.waitFor(`!!document.querySelector('mv-island .yours')`);
  await stage('treasure-searching', undefined, 'treasure-voted');
  hold(false);
  // A casa cavada é a errada ou, com sorte, a do tesouro.
  await tv.waitFor(
    `!!document.querySelector('[data-stage="treasure-reveal"]') || document.querySelector('.group strong').innerText.trim() === '2'`,
  );
  for (const bot of bots) bot.waits = true;
  await sleep(500);
  const { game: island } = bots[0].room;
  const facts = [
    { kind: 'terrain', terrain: 2, not: true },
    { kind: 'near', terrain: 1, not: false },
    { kind: 'half', side: 1 },
    { kind: 'distance', landmark: 0, steps: 4 },
  ];
  const treasure = island.terrain.findLastIndex((kind) => kind !== 3);
  await showBoth(
    { ...island, phase: 'reveal', won: true, treasure, dug: [treasure - 1], votes: [] },
    { yourFacts: facts },
  );
  await stage('treasure-reveal');
  for (const bot of bots) bot.waits = false;
  await endGame();

  // Desarme a Bomba: a TV não recebe o manual, e o grupo junta os pedaços para acertar
  await play('defuse');
  await stage('defuse-playing');
  assert(
    !(await tv.evaluate(`!!document.querySelector('.manual')`)),
    'the manual leaked to the TV',
  );
  assert(
    (await phone.evaluate(`document.querySelectorAll('.manual .line').length`)) >= 1,
    'the phone must have its piece of the manual',
  );
  const defuse = () => bots[0].room.game;
  while (defuse().phase === 'playing') {
    const { operatorId, step } = defuse();
    // Tenta em ordem: o que falta para acertar pode estar só no celular, que o teste não lê.
    const operator = bots.find((bot) => bot.room.you === operatorId);
    for (let option = 0; option < 6 && defuse().step === step; option++) {
      if (defuse().phase !== 'playing') break;
      if (operator)
        operator.send({ type: 'game.action', action: { type: 'choose', round: step, option } });
      else
        await phone.evaluate(
          `document.querySelectorAll('mv-color-pads .pad, .numbers .option')[${option}]?.click()`,
        );
      await sleep(120);
    }
  }
  await stage('defuse-reveal');
  await endGame();

  // Sintonia: o ponto secreto só vai para quem dá a dica
  await play('tune');
  await tv.waitFor(`!!document.querySelector('app-tune-stage')`);
  if (bots[0].room.game.guideId === 'p1') {
    await stage('tune-clue');
    assert(!(await tv.evaluate(`!!document.querySelector('.target')`)), 'the target leaked');
    await type('clue', 'sorvete');
    await tap(t.send);
  }
  await stage('tune-guessing');
  if (bots[0].room.game.guideId !== 'p1') {
    await phone.evaluate(`(() => {
      const slider = document.querySelector('.slider');
      slider.value = '70';
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await tap(t.tuneConfirm);
  }
  await stage('tune-reveal');
  await endGame();

  // Palpite
  await play('guess');
  await stage('guess-answering');
  await tv.waitFor(`${music} === 'game'`, 15_000);
  await type('guess', '42,5');
  await tap(t.send);
  await tv.waitFor(`['answer', 'right'].includes(document.documentElement.dataset.sound)`);
  await stage('guess-reveal');
  await endGame();

  // Jogos de escolher uma opção
  for (const id of ['quiz', 'math', 'colors', 'likely', 'truth', 'odd', 'rather']) {
    await play(id);
    await stage(`${id}-answering`);
    await phone.waitFor(`!!document.querySelector('.option:not(:disabled)')`);
    if (id === 'truth')
      await phone.evaluate(`document.querySelectorAll('.bets .option')[2].click()`);
    await phone.evaluate(`document.querySelector('.stack .option').click()`);
    if (id === 'likely') {
      // A frase é sorteada: a tela tem de caber com a mais comprida.
      await tv.waitFor(`!!document.querySelector('[data-stage="likely-reveal"]')`);
      const [prompt] = LIKELY_PROMPTS.map((item) => item[language]).sort(
        (a, b) => b.length - a.length,
      );
      const { room } = bots[0];
      const state = { type: 'state', room: { ...room, you: null, game: { ...room.game, prompt } } };
      await tv.evaluate(
        `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify(state))} }))`,
      );
      await tv.waitFor(`document.body.innerText.includes(${JSON.stringify(prompt)})`);
    }
    await stage(`${id}-reveal`);
    await endGame();
  }

  // Perguntas da casa: o dono escreve, a TV guarda e nunca mostra as respostas antes da hora
  await phone.evaluate(
    `document.querySelectorAll('details').forEach((item) => (item.open = true))`,
  );
  for (const index of [1, 2, 3]) {
    await type(
      'house-question',
      `Qual foi a viagem mais comprida que a turma já fez, número ${index}?`,
    );
    await type('house-right', `Para a praia, em ${2010 + index}`);
    await type('house-wrong1', 'Para a serra gaúcha');
    await type('house-wrong2', 'Para a chapada');
    await type('house-wrong3', 'Para o sítio do avô');
    await tap(t.houseAdd);
    await phone.waitFor(`document.body.innerText.includes(${JSON.stringify(t.houseTitle(index))})`);
  }
  assert(
    JSON.parse(await tv.evaluate(`localStorage.getItem('muvuki.house')`)).length === 3,
    'the TV must keep the house questions',
  );
  assert(bots[0].room.house === null, 'the answers leaked to a player');
  await phone.evaluate(`document.querySelector('app-house-panel').scrollIntoView()`);
  await stage('lobby', undefined, 'lobby-house');
  bots[0].waits = true;
  await play('house');
  await stage('house-answering');
  await phone.waitFor(`document.body.innerText.includes(${JSON.stringify(t.housePresenter)})`);
  bots[0].waits = false;
  bots[0].play(bots[0].room.game);
  await stage('house-reveal');
  await endGame();

  // Vinte e Um: com 21 de saída não há botão e a rodada vira sozinha, por isso o clique se repete
  await play('blackjack');
  await stage('blackjack-playing');
  await phone.evaluate(`window.autoplay = setInterval(() => ${button(t.stand)}?.click(), 150)`);
  await stage('blackjack-reveal');
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Sequência
  await play('sequence');
  await stage('sequence-show');
  await tv.waitFor(`document.querySelectorAll('mv-color-pads .pad:not(.dim)').length === 1`);
  await stage('sequence-input');
  for (const value of bots[0].sequence)
    await phone.evaluate(`document.querySelectorAll('mv-color-pads .pad')[${value}].click()`);
  await stage('sequence-reveal');
  assert(
    (await phone.evaluate('document.body.innerText')).includes(t.youStay),
    'the right sequence must keep the phone in the game',
  );
  await endGame();

  // Palavra Secreta: as letras dos outros não aparecem na TV
  bots[0].waits = true;
  await play('word');
  await stage('word-answering');
  // A jogada de outra pessoa não apaga o que se digita, e o campo não passa do tamanho da palavra.
  await type('word', 'zebrados');
  bots[0].waits = false;
  bots[0].play(bots[0].room.game);
  await sleep(500);
  assert(
    (await phone.evaluate(`document.querySelector('input[name="word"]').value`)) === 'zebra',
    'typing must survive the moves of the others and stop at five letters',
  );
  // Palavra que não existe: avisa, não gasta a tentativa e deixa o texto para corrigir.
  await type('word', 'xzxzx');
  await tap(t.tryWord);
  await phone.waitFor(`document.body.innerText.includes(${JSON.stringify(t.errors.unknown_word)})`);
  assert(
    await phone.evaluate(
      `!document.querySelector('.tile') && document.querySelector('input[name="word"]').value === 'xzxzx'`,
    ),
    'an unknown word must not spend a try',
  );
  await stage('word-answering', undefined, 'word-unknown');
  for (let index = 1; index <= 6; index++) {
    await type('word', WORDS[0]);
    await tap(t.tryWord);
    await phone.waitFor(
      `document.querySelectorAll('.tile').length === ${index * 5} || !document.querySelector('input')`,
    );
    if (index === 1)
      assert(
        !(await tv.evaluate('document.body.innerText')).includes(WORDS[0]),
        'a try leaked to the TV',
      );
    if (!(await phone.evaluate(`!!document.querySelector('input')`))) break;
  }
  await stage('word-reveal');
  await endGame();

  // Última Carta, até alguém ganhar
  await play('lastcard');
  await stage('lastcard-playing');
  await phone.evaluate(`window.autoplay = setInterval(() => {
    const next =
      document.querySelector('.colors .option') ??
      document.querySelector('.hand-card:not(:disabled)') ??
      ${button(t.drawCard)} ??
      ${button(t.passTurn)};
    if (next) next.click();
  }, 150)`);
  await stage('lastcard-reveal', 90_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Blefe: a TV só mostra as mentiras na votação
  await play('bluff');
  await stage('bluff-writing');
  await type('lie', 'minha mentira');
  await tap(t.send);
  await stage('bluff-voting');
  assert(
    (await tv.evaluate('document.body.innerText')).includes('MINHA MENTIRA'),
    'the lie must be among the options',
  );
  await phone.waitFor(`document.querySelectorAll('.option:disabled').length === 1`);
  await phone.evaluate(`document.querySelector('.option:not(:disabled)').click()`);
  await stage('bluff-reveal');
  await endGame();

  // Rabisco: a TV mostra o desenho e nunca a palavra. O celular é conferido nos dois papéis:
  // o que o sorteio não der é posto no estado.
  await play('draw');
  await stage('draw-drawing');
  const { game: drawGame } = bots[0].room;
  const isArtist = drawGame.artistId === 'p1';
  const drawnWord = isArtist
    ? await phone.evaluate(`document.querySelector('.word').textContent`)
    : bots.find((bot) => bot.room.you === drawGame.artistId).room.game.word;
  assert(drawnWord, 'the artist did not receive the word');
  const drawLine = async () => {
    const [x, y] = await phone.evaluate(`(() => {
      document.querySelector('.paper').scrollIntoView({ block: 'center' });
      const box = document.querySelector('.paper').getBoundingClientRect();
      return [box.left, box.top];
    })()`);
    const touch = (type, step) =>
      phone.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: step ? [{ x: x + 30 * step, y: y + 20 * step }] : [],
      });
    const before = await phone.evaluate(`document.querySelectorAll('.paper polyline').length`);
    await touch('touchStart', 1);
    for (let step = 2; step <= 6; step++) await touch('touchMove', step);
    await touch('touchEnd');
    await phone.waitFor(`document.querySelectorAll('.paper polyline').length === ${before + 1}`);
    const points = await phone.evaluate(
      `[...document.querySelectorAll('.paper polyline')].pop().getAttribute('points').split(' ').length`,
    );
    assert(points >= 8, `the finger line lost points: ${points}`);
  };
  const guessOnPhone = async () => {
    await type('word', 'um palpite errado');
    await tap(t.send);
  };
  if (isArtist) await drawLine();
  else {
    await guessOnPhone();
    await tv.waitFor(`document.body.innerText.includes('um palpite errado')`);
  }
  await tv.waitFor(`document.querySelectorAll('.paper polyline').length === 1`);
  assert(
    !(await tv.evaluate('document.documentElement.outerHTML')).includes(`>${drawnWord}<`),
    'the word leaked to the TV',
  );
  await stage('draw-drawing');
  await phone.evaluate(
    `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(
      JSON.stringify({
        type: 'state',
        room: {
          ...bots[0].room,
          you: 'p1',
          game: isArtist
            ? { ...drawGame, artistId: 'p2', word: null, strokes: [] }
            : { ...drawGame, artistId: 'p1', word: 'guarda-chuva', strokes: [] },
        },
      }),
    )} }))`,
  );
  // O servidor não conhece este papel: o que o celular mandar agora não sai daqui.
  await phone.evaluate('window.lastSocket.send = () => {}');
  await phone.waitFor(`!!document.querySelector('${isArtist ? 'input' : '.paper'}')`);
  if (!isArtist) await drawLine();
  await stage('draw-drawing');
  await phone.evaluate('delete window.lastSocket.send');
  // Todos acertam menos o celular, e a rodada termina pelo tempo ou pelo palpite dele.
  for (const bot of bots)
    if (bot.room.you !== drawGame.artistId)
      bot.send({ type: 'game.action', action: { type: 'word', word: drawnWord } });
  if (!isArtist) {
    await tv.waitFor(
      `document.querySelectorAll('.side .list mv-player').length === ${PLAYERS - 2}`,
    );
    await type('word', drawnWord);
    await tap(t.send);
  }
  await stage('draw-reveal');
  assert(
    (await tv.evaluate(`document.querySelector('.word').textContent`)) === drawnWord,
    'the TV must show the word at the end',
  );
  await endGame();

  // Quem Me Conhece: cada um escreve sobre si e não responde a própria pergunta
  await play('friends');
  await stage('friends-writing');
  await tap(t.friendsIdea);
  await type('right', 'Cuscuz');
  await type('wrong1', 'cuscuz!');
  await type('wrong2', 'Pizza');
  await tap(t.send);
  await phone.waitFor(
    `document.body.innerText.includes(${JSON.stringify(t.errors.answers_repeat)})`,
  );
  await type('wrong1', 'Feijoada');
  await tap(t.send);
  await stage('friends-answering');
  const authorId = bots[0].room.game.authorId;
  assert(authorId, 'the question must have an author');
  if (authorId === 'p1')
    assert(
      await phone.evaluate(`!document.querySelector('.stack .option:not(:disabled)')`),
      'the author must not answer',
    );
  else await phone.evaluate(`document.querySelector('.stack .option').click()`);
  await stage('friends-reveal');
  await endGame();

  // Memória: o celular vira duas cartas na vez dele
  await play('memory');
  await stage('memory-playing');
  await phone.waitFor(`!!document.querySelector('mv-memory-board button:not(:disabled)')`, 60_000);
  await phone.evaluate(`window.autoplay = setInterval(() => {
    const cards = document.querySelectorAll('mv-memory-board button:not(:disabled)');
    cards[Math.floor(Math.random() * cards.length)]?.click();
  }, 150)`);
  await tv.waitFor(`document.querySelectorAll('mv-memory-board .up').length >= 2`);
  await stage('memory-showing', 30_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Dedo Nervoso: conta cada toque
  await play('taps');
  await stage('taps-waiting');
  await phone.waitFor(`!!document.querySelector('.pad.go')`);
  for (let index = 1; index <= 12; index++) {
    await phone.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 100 + index * 10, y: 400 }],
    });
    await phone.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await phone.waitFor(`document.querySelector('.pad strong').innerText === '12'`);
  await stage('taps-go');
  await stage('taps-reveal', 20_000);
  await phone.waitFor(`document.body.innerText.includes(${JSON.stringify(t.taps(12))})`);
  await endGame();

  // Bomba-Relógio: explode sozinha
  await play('bomb');
  await stage('bomb-playing');
  await phone.evaluate(
    `window.autoplay = setInterval(() => document.querySelector('.option')?.click(), 400)`,
  );
  await stage('bomb-reveal', 45_000);
  await phone.evaluate('clearInterval(window.autoplay)');
  await endGame();

  // Impostor: o segredo não pode aparecer na TV antes do fim
  await play('impostor');
  await stage('impostor-secret');
  const word = secretWord();
  assert(word, 'no player received the secret word');
  const assertHidden = async () => {
    const html = await tv.evaluate('document.documentElement.outerHTML');
    assert(!html.includes(word), 'the secret word leaked to the TV');
  };
  await assertHidden();
  await tap(t.revealSecret);
  const impostor = impostorId() === 'p1';
  await phone.waitFor(
    `document.querySelector('.card').innerText.includes(${JSON.stringify(impostor ? t.youAreImpostor : word)})`,
  );
  await tap(t.seen);
  await stage('impostor-clues');
  await type('clue', 'dica da ana');
  await tap(t.sendClue);
  await stage('impostor-discussion');
  await assertHidden();
  await tap(t.readyToVote);
  await stage('impostor-voting');
  await assertHidden();
  const target = await phone.evaluate(`document.querySelectorAll('.option').length`);
  assert(target === PLAYERS - 1, `expected ${PLAYERS - 1} accusation options, got ${target}`);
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
  // Um torneio inteiro demora demais: o placar dele é este mesmo, com um torneio posto no estado.
  const games = ['quiz', 'rather', 'bluff', 'word', 'bomb', 'math', 'impostor'];
  for (const [index, name, hasTeams] of [
    [1, 'results', false],
    [6, 'champion', false],
    [1, 'results', true],
    [6, 'champion', true],
  ]) {
    const { room } = bots[0];
    const scores = room.players.map(({ id }, place) => ({
      playerId: id,
      points: 4_000 - place * 250,
    }));
    // Os maiores textos possíveis, para conferir se cabem com oito jogadores.
    const item = (kind, value, of, best) => ({ kind, value, of, best });
    const highlights = room.players.map(({ id }, place) => ({
      playerId: id,
      items: [
        index === 6 ? item('gamesWon', 2, null, !place) : item('place', place + 1, null, !place),
        item('right', 12 - place, 12, !place),
        place % 2
          ? item('averageTime', 2_345, null, place === 1)
          : item('fooled', 3, null, place === 2),
      ],
    }));
    const rounds = games.slice(0, index + 1).map(() => scores);
    const state = {
      ...room,
      players: room.players.map((player, place) => ({
        ...player,
        team: hasTeams ? place % 2 : null,
      })),
      results: { ...room.results, highlights },
      audienceResult: { right: 13, total: 20 },
      tournament: { games, index, scores, rounds, highlights },
    };
    for (const [page, you] of [
      [tv, null],
      [phone, 'p1'],
    ])
      await page.evaluate(
        `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room: { ...state, you } }))} }))`,
      );
    const title = JSON.stringify(index === 6 ? t.tournamentOver : t.tournamentScores);
    for (const page of pages) await page.waitFor(`document.body.innerText.includes(${title})`);
    for (const page of pages)
      assert(
        (await page.evaluate(`document.querySelectorAll('mv-highlights .item').length`)) ===
          PLAYERS * 3,
        'every player must have the reasons for the score',
      );
    for (const page of pages)
      await page.waitFor(`!!document.querySelector('mv-team-scores p') === ${hasTeams}`);
    await stage(name);
    assert(
      await phone.evaluate('document.documentElement.scrollWidth <= innerWidth'),
      'the scores must fit the phone width',
    );
  }
  // O próximo estado do servidor traz o placar de verdade.
  bots[0].send({ type: 'ready', ready: true });
  bots[0].send({ type: 'ready', ready: false });
  // Repete o mesmo jogo e volta ao salão
  await tap(t.playAgain);
  await stage('impostor-secret');
  await endGame();
  // Prêmios da festa: um para cada jogador
  await tap(t.awards);
  await tv.waitFor(`document.querySelectorAll('.awards li').length === ${PLAYERS}`);
  await phone.waitFor(`document.body.innerText.includes(${JSON.stringify(t.yourAward)})`);
  // Os cartões entram um de cada vez.
  await sleep(4_500);
  await stage('awards');
  // E os mais longos, para conferir se cabem.
  const kinds = AWARD_KINDS.map((kind) => [kind, Object.values(t.awardKinds[kind]).join('').length])
    .sort((a, b) => b[1] - a[1])
    .slice(0, PLAYERS);
  const { room: awardsRoom } = bots[0];
  const awards = awardsRoom.players.map(({ id }, index) => ({
    playerId: id,
    kind: kinds[index][0],
  }));
  await tv.evaluate(
    `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room: { ...awardsRoom, you: null, awards } }))} }))`,
  );
  await stage('awards');
  await tap(t.nextGame);
  await stage('lobby');
  // O dono muda as regras do jogo em que votou
  await tap(t.games.impostor.name);
  await phone.evaluate(
    `document.querySelectorAll('details').forEach((item) => (item.open = true))`,
  );
  await phone.waitFor(
    `document.body.innerText.includes(${JSON.stringify(t.rulesOf(t.games.impostor.name))})`,
  );
  await phone.evaluate(`document.querySelectorAll('.step')[1].click()`);
  await phone.waitFor(`document.querySelector('.rule strong').innerText === '40 s'`);
  await stage('lobby');
  if (shots) {
    await phone.send('Emulation.setDeviceMetricsOverride', { ...PHONE, height: 2600 });
    await phone.screenshot(join(shots, '99-settings-phone.png'));
    await phone.send('Emulation.setDeviceMetricsOverride', PHONE);
  }
  await tap(t.defaults);

  // Celular recarregado volta para a mesma vaga
  await phone.goto(`${ORIGIN}/play/${code}`);
  await phone.waitFor(`!!document.querySelector('app-lobby')`);
  await tv.waitFor(
    `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
  );

  // Reflexo
  await play('reflex');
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

  // A TV guarda as perguntas que já saíram.
  const saved = await tv.evaluate(`localStorage.getItem('muvuki.seen')`);
  assert(JSON.parse(saved ?? '{}').quiz, `the tv did not save the questions: ${saved}`);

  // Versão nova no meio da partida: as telas avisam, a partida segue e, depois dela, o servidor é trocado
  const shows = (text) => `document.body.innerText.includes(${JSON.stringify(text)})`;
  server.kill('SIGUSR2');
  for (const page of [tv, phone]) await page.waitFor(shows(t.updateLater));
  await stage('reflex-reveal');
  // O controle do Reflexo ocupa o celular inteiro, sem o botão de encerrar.
  await phone.evaluate(`window.lastSocket.send('{"type":"host.lobby"}')`);
  await stage('lobby');
  for (const page of pages) {
    await page.waitFor(shows(t.updateNow));
    // Finge que a página é da versão anterior: ela precisa recarregar sozinha.
    await page.evaluate(`document.querySelector('meta[name="version"]').content = 'old'`);
    const release = await page.evaluate(`document.querySelector('mv-logo small').innerText`);
    assert(release === RELEASE, `unexpected release next to the name: ${release}`);
  }
  const stopped = once(server, 'exit');
  server.kill('SIGTERM');
  await stopped;
  server = await startServer();
  for (const page of pages) {
    const isNew = `(document.querySelector('meta[name="version"]') || {}).content`;
    await page.waitFor(`![undefined, 'old'].includes(${isNew})`);
    await page.waitFor(`!!document.querySelector('app-lobby') && !${shows(t.updateNow)}`);
  }
  // A sala restaurada já mostra todos os jogadores: espera a conexão de cada um antes de jogar.
  for (const bot of bots) bot.resume();
  await Promise.all(bots.map((bot) => once(bot.socket, 'open')));
  await tv.waitFor(
    `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
  );
  // E a festa continua.
  await play('quiz');
  await stage('quiz-answering');

  for (const page of pages) problems.push(...page.errors);
  assert(!problems.length, `${problems.length} problems`);
  console.log(
    `Party ok in ${language} on Chromium 68 and phone (${seen.length} stages, reaction ${reaction})`,
  );
} finally {
  // Aparecem mesmo que a festa pare no meio.
  if (problems.length) console.error(problems.join('\n'));
  for (const bot of bots) bot.socket.terminate();
  await Promise.all(pages.map((page) => page.close()));
  if (server?.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
  await rm(stateFolder, { recursive: true, force: true });
}
