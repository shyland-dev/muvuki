// Festa completa contra o servidor real: painel no Chromium 68, um aparelho em um Chromium atual e mais 7 ou 11 jogadores simulados.
// Falha com erro de JS, tela do painel cortada, aparelho com rolagem lateral ou segredo aparecendo no painel.
// CHECK_LANGUAGE=pt|en|es escolhe o idioma da partida (padrão: pt).
// CHECK_PART=1|2|3|4|5|6|7|8 joga só uma das oito partes, que somadas são a festa inteira.
// SCREENSHOTS=<pasta> grava as telas.
// O painel abre com janela, se houver onde (`DISPLAY`): o headless do Chromium 68 sobrepõe letras e mede errado.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, globSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AVATARS, AWARD_KINDS, CHOICES, LANGUAGES, LIMITS, REACTIONS } from '@muvuki/shared';
import { LIKELY_PROMPTS } from '../../backend/src/games/likely-prompts.ts';
import { en } from '../projects/client/src/i18n/en.ts';
import { es } from '../projects/client/src/i18n/es.ts';
import { pt } from '../projects/client/src/i18n/pt.ts';
import { BOT_NAMES, GUEST, createBots, solutionOf } from './bots.mjs';
import { auditReport, auditScreen } from './screen-audit.mjs';
import { openBrowser, waitForOutput } from './browser.mjs';
import { killOnExit, temporaryFolder } from './cleanup.mjs';
import { fillRanking } from './fill-ranking.mjs';

const MESSAGES = { pt, en, es };
const language = process.env.CHECK_LANGUAGE ?? 'pt';
const t = MESSAGES[language];
if (!t) throw new Error(`Unknown CHECK_LANGUAGE: ${language}`);
/** Uma porta por idioma, para dar para rodar dois ao mesmo tempo. */
/** Cada parte joga alguns jogos em uma sala própria, e podem rodar ao mesmo tempo. Sem escolha, joga tudo. */
const part = Number(process.env.CHECK_PART ?? 0);
const isPart = (number) => !part || part === number;
const PORT = 4390 + LANGUAGES.indexOf(language) + part * 10;
/** O painel sem a lista de cartas já resolvidas: a atual entra nela se alguém acertar durante a conferência. */
const WITHOUT_LOG = `(() => {
  const page = document.documentElement.cloneNode(true);
  for (const log of page.querySelectorAll('.log')) log.remove();
  return page.outerHTML;
})()`;
const LONG_MESSAGE = 'mensagem bem comprida '.repeat(6).slice(0, 119);
const DEVICE = { width: 360, height: 740, deviceScaleFactor: 2, mobile: true };
const PANEL = { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false };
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
/** O controle: aparelho pequeno, aparelho deitado, tablet nas duas posições e notebook. A última é a das capturas. */
const CONTROLS = [
  [320, 568],
  [740, 360],
  [820, 1180],
  [1180, 820],
  [1366, 768],
  [DEVICE.width, DEVICE.height],
];
const ORIGIN = `http://localhost:${PORT}`;
/** Jogadores na sala, contando o aparelho. */
const PLAYERS = Number(process.env.CHECK_PLAYERS ?? 8);
const BOTS = BOT_NAMES.slice(0, PLAYERS - 1);
const isFull = PLAYERS === LIMITS.playersPerRoom;
const chromium68 = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const libraries = { LD_LIBRARY_PATH: join(chromium68, 'libs/usr/lib/x86_64-linux-gnu') };
const deviceBinary = [
  process.env.CHROMIUM,
  '/usr/bin/google-chrome',
  ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux64/chrome')),
].find((path) => path && existsSync(path));
if (!deviceBinary) throw new Error('No current Chromium found: set CHROMIUM');
const shots = process.env.SCREENSHOTS;
/** Grava também os outros aparelhos: demora mais. */
const devices = shots && process.env.DEVICES;
if (shots) await mkdir(shots, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Quanto cada tela precisou encolher para caber. */
const shrunk = new Map();
const SMALLEST_FIT = 0.8;
const problems = [];
let bots = [];
const { Bot, Guest, secrets, secretWord, impostorId, words } = createBots({
  port: PORT,
  language,
  problems,
  bots: () => bots,
});
const stateFolder = temporaryFolder('muvuki-state-');
fillRanking(join(stateFolder, 'muvuki.db'));
const RELEASE = 'v0.123-rc.10';
/** O aparelho ignora um segundo toque antes disto: o do guia não pode vir colado no do salão. */
const DOUBLE_TAP_MS = 400;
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
  killOnExit(child);
  child.stderr.pipe(process.stderr);
  await waitForOutput(child, child.stdout, /listening/);
  return child;
};
let server;
const pages = [];
try {
  server = await startServer();
  const panel = await openBrowser({
    name: 'panel',
    binary: join(chromium68, 'chrome-linux/chrome'),
    env: libraries,
    // Som só depois de um toque, como nos navegadores mais novos.
    args: [
      '--window-size=1920,1080',
      '--autoplay-policy=document-user-activation-required',
      '--disable-features=AutoplayIgnoreWebAudio',
    ],
    // Sem janela, o Chromium 68 sobrepõe as letras, e os textos ocupam menos do que na TV.
    headless: !process.env.DISPLAY,
  });
  pages.push(panel);
  await panel.send('Emulation.setDeviceMetricsOverride', PANEL);
  // Sem placa de vídeo, o automático desligaria as animações: aqui elas também são conferidas.
  await panel.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('muvuki.effects', 'full');`,
  });
  const device = await openBrowser({
    name: 'device',
    binary: deviceBinary,
    // O Chrome instalado no sistema já tem as bibliotecas dele.
    env: deviceBinary.startsWith('/usr/') ? {} : libraries,
  });
  pages.push(device);
  await device.send('Emulation.setDeviceMetricsOverride', DEVICE);
  await device.send('Emulation.setTouchEmulationEnabled', { enabled: true });

  const seen = [];
  const checkedPanels = new Set();
  const checkedControls = new Set();
  let isChatChecked = false;
  /** Espera a etapa no painel e confere se tudo cabe nas duas telas. */
  const stage = async (name, timeout, deviceName = name) => {
    await panel.waitFor(`!!document.querySelector('[data-stage="${name}"]')`, timeout);
    // Durante as partidas, o chat também aparece no painel e avisa em cada aparelho.
    if (name.includes('-') && !isChatChecked) {
      isChatChecked = true;
      for (const bot of bots.slice(0, 2)) bot.send({ type: 'chat', text: LONG_MESSAGE });
      await panel.waitFor(`document.querySelectorAll('app-chat-feed p').length === 2`);
      await device.waitFor(`document.querySelectorAll('app-chat-notice p').length === 1`);
    }
    // Nas capturas, espera as animações de entrada.
    await sleep(shots ? 900 : 150);
    const label = `${String(seen.length + 1).padStart(2, '0')}-${name}`;
    seen.push(name);
    // A fonte da LG não tem emojis: no painel, todo ícone precisa ser imagem.
    const emoji = /\p{Emoji_Presentation}/u.exec(await panel.evaluate('document.body.innerText'));
    if (emoji) problems.push(`emoji as text on the panel, ${name}: ${emoji[0]}`);
    for (const page of pages) {
      await page.waitFor('[...document.images].every((image) => image.complete)');
      const broken = await page.evaluate(
        '[...document.images].filter((image) => image.complete && !image.naturalWidth).map((image) => image.src)',
      );
      problems.push(...broken.map((src) => `image not loaded on ${name}: ${src}`));
    }
    if (shots) {
      await panel.screenshot(join(shots, `${label}-panel.png`));
      await device.screenshot(join(shots, `${label}-device.png`));
    }
    if (process.env.AUDIT) {
      await sleep(500);
      if (!checkedPanels.has(name)) await auditScreen(panel, 'panel', name);
      if (bots.length && !checkedControls.has(deviceName))
        await auditScreen(device, 'device', deviceName);
      await writeFile(process.env.AUDIT, auditReport().join('\n'));
    }
    for (const [screenWidth, screenHeight] of TV_SCREENS) {
      await panel.send('Emulation.setDeviceMetricsOverride', {
        ...PANEL,
        width: screenWidth,
        height: screenHeight,
      });
      await panel.waitFor(`innerWidth === ${screenWidth} && innerHeight === ${screenHeight}`);
      // O painel se ajusta no quadro seguinte: só conta o que continua sobrando depois de 1 s.
      let height;
      let width;
      for (let tries = 0; tries < 10; tries++) {
        if (tries) await sleep(100);
        [height, width] = await panel.evaluate(
          '[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]',
        );
        if (height <= 1 && width <= 1) break;
      }
      if (height > 1 || width > 1)
        problems.push(
          `panel ${screenWidth}x${screenHeight} overflows on ${label}: ${height}px, ${width}px`,
        );
      // O `FitScreen` é a rede de segurança: encolher muito quer dizer que a tela precisa de outro desenho.
      const fit = Number(
        await panel.evaluate(
          `document.documentElement.style.getPropertyValue('--muvuki-fit') || '1'`,
        ),
      );
      if (fit < 1) shrunk.set(name, Math.min(fit, shrunk.get(name) || 1));
      if (fit < SMALLEST_FIT)
        problems.push(`panel ${screenWidth}x${screenHeight} shrinks to ${fit} on ${label}`);
    }
    // Os outros aparelhos, uma vez por etapa.
    const resize = async (page, base, [width, height]) => {
      await page.send('Emulation.setDeviceMetricsOverride', { ...base, width, height });
      // No aparelho, `innerWidth` cresce junto com o que passa da tela: vale o tamanho do aparelho.
      const source = base.mobile ? 'screen.width' : 'innerWidth';
      await page.waitFor(`${source} === ${width}`);
      // Em uma máquina lenta a tela leva mais para se ajustar: só conta o que continua sobrando depois de 1 s.
      let over;
      for (let tries = 0; tries < 10; tries++) {
        await sleep(tries ? 100 : 60);
        over = await page.evaluate(
          `[document.documentElement.scrollHeight - ${height}, document.documentElement.scrollWidth - ${width}]`,
        );
        if (over[1] <= 1 && (over[0] <= 1 || base.mobile || height > width)) break;
      }
      return over;
    };
    const panels = checkedPanels.has(name) ? [] : [...PANELS, [PANEL.width, PANEL.height]];
    checkedPanels.add(name);
    // Gravar demora: nas etapas curtas, só mede.
    const saves = devices && !/^(sequence|reflex|taps|memory|bomb)/.test(name);
    for (const size of panels) {
      const [height, width] = await resize(panel, PANEL, size);
      const isPortrait = size[1] > size[0];
      if (width > 1 || (height > 1 && !isPortrait))
        problems.push(`panel ${size.join('x')} overflows on ${name}: ${height}px, ${width}px`);
      if (saves && size[0] !== PANEL.width)
        await panel.screenshot(join(shots, `device-${name}-panel-${size.join('x')}.png`));
    }
    // Antes de entrar na sala, o aparelho está em branco.
    if (!bots.length || checkedControls.has(deviceName)) return;
    checkedControls.add(deviceName);
    for (const size of CONTROLS) {
      const [, width] = await resize(device, DEVICE, size);
      if (width > 1)
        problems.push(`control ${size.join('x')} overflows on ${deviceName}: ${width}px`);
      // No lobby, o que interessa é a grade de jogos, mais para baixo.
      if (saves && name === 'lobby')
        await device.evaluate(`document.querySelector('.catalog')?.scrollIntoView()`);
      if (saves && size[0] !== DEVICE.width)
        await device.screenshot(join(shots, `device-${deviceName}-device-${size.join('x')}.png`));
    }
  };
  const button = (text) =>
    `[...document.querySelectorAll('button')].find((item) => !item.disabled && item.innerText.includes(${JSON.stringify(text)}))`;
  const tap = async (text) => {
    // Acha e toca de uma vez: a tela pode mudar entre um passo e outro.
    await device.waitFor(
      `(() => { const item = ${button(text)}; item?.click(); return !!item; })()`,
    );
  };
  const type = async (field, value) => {
    await device.waitFor(`!!document.querySelector('input[name="${field}"]')`);
    await device.evaluate(`(() => {
      const input = document.querySelector('input[name="${field}"]');
      input.value = ${JSON.stringify(value)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  };
  /** Toca assim que o botão existir e estiver ativo: a tela pode ainda estar sendo desenhada. */
  const press = (selector) =>
    device.waitFor(`(() => {
      const target = document.querySelector(${JSON.stringify(selector)});
      if (!target || target.disabled) return false;
      target.click();
      return true;
    })()`);
  const play = async (id) => {
    await tap(t.games[id].name);
    for (const bot of bots) bot.send({ type: 'vote', choice: id });
    await tap(t.ready);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await stage('guide');
    await sleep(DOUBLE_TAP_MS);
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
          this.addEventListener('message', (event) => {
            if (JSON.parse(event.data).type === 'state') window.lastState = event.data;
            if (!window.isHeld || JSON.parse(event.data).type !== 'state') return;
            window.heldState = event;
            event.stopImmediatePropagation();
          });
        }
      };`,
    });
  }

  // Diagnóstico
  await panel.goto(`${ORIGIN}/panel/compat`);
  const text = (id) =>
    `document.querySelector('[data-testid="${id}"]')?.textContent`.replace('?.', '.');
  await panel.waitFor(
    `!!document.querySelector('[data-testid="socket"]') && ${text('socket')} === 'ok'`,
  );
  assert(
    (await panel.evaluate(text('engine'))) === '68',
    'the panel check must run on Chromium 68',
  );

  // Entrada: a tela lembra o último idioma. O aparelho começa em outro, e vale o da sala.
  const other = LANGUAGES.find((item) => item !== language);
  await panel.evaluate(`localStorage.setItem('muvuki.language', '${language}')`);
  await panel.goto(`${ORIGIN}/panel/`);
  await stage('home');
  await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(t.slogan)})`);
  // O fundo já toca na tela inicial, para o painel não apagar antes de alguém criar a sala.
  await panel.waitFor(`document.documentElement.dataset.awake === 'video'`);
  await panel.waitFor(`document.querySelector('.awake-video').currentTime > 0.5`);
  await stage('home');
  await panel.evaluate(`document.querySelector('[data-testid="create"]').click()`);
  await stage('lobby');
  // Mostruário: todas as páginas passam sozinhas e cabem na tela
  for (const { id } of CHOICES.filter((_, index) => index % 4 === 0)) {
    await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(t.games[id].name)})`);
    await stage('lobby');
    assert(
      await panel.evaluate(
        `getComputedStyle(document.querySelector('.games .backdrop')).position === 'absolute'`,
      ),
      'the big icon must stay behind the text of the card',
    );
  }
  const code = await panel.evaluate(`${text('code')}.trim()`);
  // O QR Code pode ser de outra sala: vale o código digitado, e a URL passa a ser o dele.
  const wrongCode = code === 'ABCDE' ? 'EDCBA' : 'ABCDE';
  await device.goto(`${ORIGIN}/play/${wrongCode}`);
  await device.evaluate(`localStorage.setItem('muvuki.language', '${other}')`);
  await device.goto(`${ORIGIN}/play/${wrongCode}`);
  // Abaixo de 16 px, o Safari do iPhone dá zoom ao focar o campo.
  for (const width of [320, 375, 390, 430, 360]) {
    await device.send('Emulation.setDeviceMetricsOverride', { ...DEVICE, width });
    await device.waitFor(`innerWidth === ${width} && !!document.querySelector('input')`);
    const size = await device.evaluate(
      `Math.min(...[...document.querySelectorAll('input')].map((input) => parseFloat(getComputedStyle(input).fontSize)))`,
    );
    assert(size >= 16, `input font is ${size}px at width ${width}: iDevice would zoom in`);
  }
  await type('code', code);
  await type('name', 'Ana');
  await device.waitFor(
    `document.querySelectorAll('.avatar img').length === ${AVATARS.length} && [...document.images].every((image) => image.naturalWidth)`,
  );
  // O avatar mais parecido com os robôs da sala: os dois têm de ser diferentes.
  await press('.avatar img[src="avatars/robot.svg"]');
  if (shots) await device.screenshot(join(shots, '00-join-device.png'));
  await tap(MESSAGES[other].join);
  await device.waitFor(`!!document.querySelector('app-lobby')`);
  await device.waitFor(`location.pathname === '/play/${code}'`);
  // Dois robôs completam a sala e dão o lugar quando ela enche de gente.
  await device.evaluate(`document.querySelector('details').open = true`);
  for (const level of [0, 2]) {
    await device.waitFor(
      `document.querySelectorAll('.robots .option:not(:disabled)').length === 3`,
    );
    await device.evaluate(`document.querySelectorAll('.robots .option')[${level}].click()`);
    await panel.waitFor(
      `document.body.innerText.includes(${JSON.stringify(t.robotLevels[level])})`,
    );
  }
  await panel.waitFor(
    `document.querySelectorAll('.players .robot img[src="avatars/bot.svg"]').length === 2`,
  );
  await stage('lobby');
  bots = BOTS.map((_, index) => new Bot(code, index));
  if (!isFull) {
    // Sobra lugar, e os robôs ficam: o dono tira os dois.
    await panel.waitFor(
      `document.querySelectorAll('app-lobby .players mv-player').length === ${PLAYERS + 2}`,
    );
    for (const { id, robot } of bots[0].room.players)
      if (robot !== null)
        await device.evaluate(`window.lastSocket.send('{"type":"host.kick","playerId":"${id}"}')`);
  }
  await panel.waitFor(
    `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
  );
  await stage('lobby');

  if (isPart(1)) {
    // O dono troca o idioma e as duas telas mudam juntas. Termina no idioma da partida.
    for (const next of [...LANGUAGES.filter((item) => item !== language), language]) {
      await press('[data-testid="language"]');
      await device.waitFor(`!!document.querySelector('.drawer [lang="${next}"]')`);
      await press(`.drawer [lang="${next}"]`);
      for (const [page, text] of [
        [panel, MESSAGES[next].gamesTitle],
        [device, MESSAGES[next].voteTitle],
      ]) {
        await page.waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`);
        await page.waitFor(`document.documentElement.lang === '${MESSAGES[next].locale}'`);
      }
      await stage('lobby');
    }
  }
  /** Os controles do dono ficam recolhidos durante o jogo. */
  const openControls = () =>
    device.waitFor(
      `(() => { const controls = document.querySelector('[data-testid="room-controls"]'); if (controls) controls.open = true; return !!controls; })()`,
    );
  const endGame = async () => {
    await openControls();
    // A confirmação some quando a etapa muda: nesse caso, começa de novo.
    await device.waitFor(
      `(() => { const sure = ${button(t.endGameConfirm)}; (sure ?? ${button(t.endGame)})?.click(); return !!sure; })()`,
    );
    await stage('lobby');
  };

  /** Com os robôs parados, o estado montado fica na tela mesmo se o tempo da vez acabar no servidor. */
  let isHeld = false;
  /** Mostra um estado montado, até a sala mudar de verdade. */
  const show = (page, room) =>
    page.evaluate(
      `window.isHeld = ${isHeld}; window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room }))} }))`,
    );

  const showOnDevice = (room) => show(device, room);
  // Som: só no painel, com a música do cenário, e só o dono desliga
  const music = `document.documentElement.dataset.music`;
  const option = `[...document.querySelectorAll('.switch')].find((item) => item.textContent.includes(${JSON.stringify(t.options.music)}))`;
  // O navegador só libera o som depois de um toque de verdade: até lá, o painel avisa.
  await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(t.soundHint)})`);
  for (const type of ['mousePressed', 'mouseReleased'])
    await panel.send('Input.dispatchMouseEvent', {
      type,
      x: 1,
      y: 1,
      button: 'left',
      clickCount: 1,
    });
  await panel.waitFor(`${music} === 'lobby'`, 15_000);
  await panel.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.soundHint)})`);
  assert(!(await device.evaluate(music)), 'the device must stay silent');
  await device.evaluate(`${option}.click()`);
  await panel.waitFor(`!${music}`);
  // O clique manda o contrário do que o aparelho mostra: espera ele também saber da troca.
  await device.waitFor(`${option}.getAttribute('aria-checked') === 'false'`);
  await device.evaluate(`${option}.click()`);
  await panel.waitFor(`${music} === 'lobby'`, 15_000);

  const autoplay = (selector) =>
    device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('${selector}')?.click(), 200)`,
    );
  const showGame = async (game) => {
    const { room } = bots[0];
    await show(panel, { ...room, you: null, game: { ...game, participating: false } });
    await show(device, {
      ...room,
      you: room.players.find((player) => player.host).id,
      game: { ...game, participating: true },
    });
  };
  const pause = async () => {
    await device.evaluate('clearInterval(window.autoplay)');
    for (const bot of bots) bot.waits = true;
    while (bots[0].room.game.phase !== 'choosing') await sleep(50);
    return bots[0].room.game;
  };
  /** Para onde está, em qualquer etapa: os estados novos do servidor esperam. */
  const freeze = async () => {
    isHeld = true;
    for (const bot of bots) bot.waits = true;
    return bots[0].room.game;
  };
  const resume = async () => {
    if (isHeld) hold(false);
    for (const bot of bots) bot.waits = false;
    await endGame();
  };

  if (isPart(1)) {
    // Tela acesa: Wake Lock no aparelho e vídeo no painel, cujo navegador não tem o recurso
    await panel.waitFor(`document.documentElement.dataset.awake === 'video'`);
    await panel.waitFor(`document.querySelector('.awake-video').currentTime > 0.5`);
    assert(
      (await panel.evaluate('getComputedStyle(document.body).backgroundColor')) ===
        'rgba(0, 0, 0, 0)',
      'the page background must not cover the video',
    );
    await device.waitFor(`!!document.documentElement.dataset.awake`);
    // Se o painel parar o vídeo, ele volta sozinho.
    await panel.evaluate(`document.querySelector('.awake-video').pause()`);
    await panel.waitFor(`!document.querySelector('.awake-video').paused`, 15_000);

    // Times: o dono liga, cada um escolhe o seu, e as cores aparecem nas duas telas
    const teams = `[...document.querySelectorAll('.switch')].find((item) => item.textContent.includes(${JSON.stringify(t.options.teams)}))`;
    await device.evaluate(`${teams}.click()`);
    await device.waitFor(`document.querySelectorAll('.teams mv-player').length === ${PLAYERS}`);
    await device.evaluate(
      `[...document.querySelectorAll('.teams .option')].find((item) => item.getAttribute('aria-pressed') === 'false').click()`,
    );
    await device.waitFor(
      `document.querySelectorAll('.teams .option')[1].querySelectorAll('mv-player').length === ${PLAYERS / 2 + 1}`,
    );
    await panel.waitFor(`document.querySelectorAll('.chip.team').length >= ${PLAYERS}`);
    await stage('lobby');
    await device.evaluate(`${teams}.click()`);
    await panel.waitFor(`!document.querySelector('.chip.team')`);

    // Reações: por todo o painel, poucas na beirada do aparelho, que pode escondê-las, e somem sozinhas
    await press('app-reaction-bar button');
    for (const bot of bots) bot.send({ type: 'react', reaction: REACTIONS[bot.index % 6] });
    await panel.waitFor(`document.querySelectorAll('mv-reactions img').length === ${PLAYERS} * 2`);
    await stage('lobby');
    await panel.waitFor(`!document.querySelector('mv-reactions div')`);
    const edge = `document.querySelectorAll('mv-reactions.edge > div').length`;
    for (const bot of bots) bot.send({ type: 'react', reaction: 'love' });
    await device.waitFor(`${edge} === 4`);
    await press('[data-testid="device"]');
    await stage('lobby');
    await press('[data-testid="reactions"]');
    await device.waitFor(`${edge} === 0`);
    await press('[data-testid="reactions"]');
    await press('[data-testid="close"]');

    // Chat: a mensagem mais longa cabe nas duas telas, e o contador some ao abrir
    for (const bot of bots.slice(0, 3)) bot.send({ type: 'chat', text: LONG_MESSAGE });
    await device.waitFor(`document.querySelector('[data-testid="chat"] b')?.innerText === '3'`);
    await panel.waitFor(`document.querySelectorAll('app-chat-feed p').length === 2`);
    await press('[data-testid="chat"]');
    await device.waitFor(`document.querySelectorAll('.messages li').length === 3`);
    await stage('lobby');
    await device.waitFor(`!document.querySelector('[data-testid="chat"] b')`);
    // O teclado cobre a página sem encolhê-la: o campo e o botão de fechar ficam na área que sobra.
    await device.evaluate(`(async () => {
      const viewport = window.visualViewport;
      const saved = Object.getOwnPropertyDescriptor(window, 'visualViewport');
      const resize = async () => {
        viewport.dispatchEvent(new Event('resize'));
        await new Promise((done) => setTimeout(done, 200));
      };
      Object.defineProperty(window, 'visualViewport', {
        configurable: true,
        value: { offsetTop: 60, height: 300, scale: 1 },
      });
      await resize();
      const top = document.querySelector('.drawer header').getBoundingClientRect().top;
      const bottom = document.querySelector('.drawer form').getBoundingClientRect().bottom;
      const list = document.querySelector('.drawer .messages');
      const isAtEnd = list.scrollTop + list.clientHeight > list.scrollHeight - 2;
      window.keyboardFit = { top, bottom, isAtEnd };
      Object.defineProperty(window, 'visualViewport', saved);
      await resize();
    })(), true`);
    const keyboard = await device.waitFor('window.keyboardFit');
    assert(
      keyboard.top >= 59 && keyboard.bottom <= 361 && keyboard.isAtEnd,
      `the keyboard covers the chat: ${JSON.stringify(keyboard)}`,
    );
    await press('[data-testid="people"]');
    await device.waitFor(`document.querySelectorAll('.drawer li mv-player').length === ${PLAYERS}`);
    await stage('lobby');
    await press('[data-testid="close"]');

    // Busca: em qualquer idioma, com ou sem acento
    const search = (value) =>
      device.evaluate(`(() => {
        const input = document.querySelector('input[type="search"]');
        input.value = ${JSON.stringify(value)};
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
    for (const { games } of Object.values(MESSAGES)) {
      await search(games.memory.name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase());
      await device.waitFor(
        `document.querySelector('.catalog .game strong')?.innerText === ${JSON.stringify(t.games.memory.name)}`,
      );
    }
    await search('zzzz');
    await device.waitFor(`document.body.innerText.includes(${JSON.stringify(t.noGames)})`);
    await search('');

    // Jogos votados ficam fixos no painel: primeiro dois, depois um para cada jogador
    const pinned = async (ids) => {
      await tap(t.games[ids[0]].name);
      bots.forEach((bot, index) =>
        bot.send({ type: 'vote', choice: ids[(index + 1) % ids.length] }),
      );
      const names = JSON.stringify(ids.map((id) => t.games[id].name));
      const shown = `${names}.every((name) => [...document.querySelectorAll('.game-name')].slice(0, ${ids.length}).some((item) => item.innerText.trim() === name))`;
      await panel.waitFor(shown);
      await stage('lobby');
      // Passa uma troca de página do mostruário.
      await sleep(5_200);
      assert(await panel.evaluate(shown), 'the voted games must stay on the panel');
      assert(
        await panel.evaluate(
          `getComputedStyle(document.querySelector('.games .selected')).borderTopColor === getComputedStyle(document.querySelector('.game-votes')).color`,
        ),
        'the leading game must stand out on the panel',
      );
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
    await panel.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.startsIn)})`);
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
    await panel.waitFor(`${music} === 'guide'`, 15_000);
    // Quem cai aparece com o tempo que falta para perder a vaga, e some ao voltar.
    const lost = [bots[5], bots[6]];
    for (const bot of lost) bot.socket.terminate();
    await panel.waitFor(`document.querySelectorAll('mv-offline-players mv-elapsed').length === 2`);
    await panel.waitFor(`/1:5\\d/.test(document.querySelector('mv-offline-players').innerText)`);
    await stage('guide');
    await tap(t.back);
    await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(t.leavesIn)})`);
    await stage('lobby');
    for (const bot of lost) bot.resume();
    await panel.waitFor(`!document.body.innerText.includes(${JSON.stringify(t.leavesIn)})`);

    // Torneio: sete jogos sorteados, guia do primeiro e volta ao salão
    await voteAll('tournament');
    await stage('lineup');
    await tap(t.gameCount(7));
    await panel.waitFor(`document.querySelectorAll('.lineup li').length === 7`);
    await stage('lineup');
    await tap(t.ready);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await stage('guide');
    await panel.waitFor(
      `document.body.innerText.includes(${JSON.stringify(t.tournamentProgress(1, 7))})`,
    );
    await tap(t.endTournament);
    await stage('lobby');

    // Chefão: a cor do ataque só aparece no painel
    await play('boss');
    await stage('boss-fighting');
    await press('.options .option');
    await stage('boss-defending', 30_000);
    const attack = await panel.evaluate(
      `document.querySelector('.attack strong').innerText.trim()`,
    );
    assert(attack, 'the panel must show the color of the attack');
    assert(
      bots.every((bot) => bot.room.game.attackColor === null),
      'the attack leaked to a device',
    );
    await device.evaluate(`document.querySelector('mv-color-pads .pad')?.click()`);
    await stage('boss-reveal', 60_000);
    await endGame();

    // Plateia: quem chega com a sala cheia assiste e aposta. O aparelho mostra a tela dela com o estado recebido.
    const guest = isFull ? new Guest(code, BOTS.length) : null;
    if (guest) {
      await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(`${t.audience} 1`)})`);
      await showOnDevice(guest.room);
      await device.waitFor(`!!document.querySelector('app-audience')`);
      await stage('lobby', undefined, 'audience');
    }
    // Qualquer mudança na sala devolve ao aparelho a tela dele.
    const restoreDevice = async () => {
      bots[0].send({ type: 'vote', choice: 'tug' });
      guest?.send({ type: 'ready', ready: false });
      await device.waitFor(`!document.querySelector('app-audience')`);
    };
    if (guest) await restoreDevice();

    // Cabo de Guerra, com a aposta da plateia no guia
    await tap(t.games.tug.name);
    for (const bot of bots) bot.send({ type: 'vote', choice: 'tug' });
    await tap(t.ready);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await stage('guide');
    if (guest) {
      guest.send({ type: 'audience.pick', playerId: 'p1' });
      await panel.waitFor(
        `document.body.innerText.includes(${JSON.stringify(t.audienceBets(1, 1))})`,
      );
      await showOnDevice(guest.room);
      await device.waitFor(
        `document.querySelectorAll('app-audience .option').length === ${PLAYERS}`,
      );
      await stage('guide', undefined, 'audience-bets');
      await restoreDevice();
    }
    await sleep(DOUBLE_TAP_MS);
    await tap(t.gotIt);
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await stage('tug-pulling');
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.options .option:not(:disabled)')?.click(), 400)`,
    );
    await stage('tug-reveal', 60_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();
    if (guest) {
      guest.send({ type: 'player.leave' });
      await panel.waitFor(
        `!document.body.innerText.includes(${JSON.stringify(`${t.audience} 1`)})`,
      );
    }

    // Fuga: as pistas ficam só nos aparelhos. O teste passa por todos os cadeados chutando as opções.
    await play('escape');
    await stage('escape-searching');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.clue')`)),
      'a clue leaked to the panel',
    );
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
      const values = { code: [1, 2, 3, 4], order: [0, 1, 2, 3], sum: [4, 2], doors: [7] }[
        lock.kind
      ];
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
        [panel, null],
        [device, 'p1'],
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
      await device.waitFor(`document.querySelectorAll('.clue').length === ${clues.length}`);
      await stage('escape-searching', undefined, `escape-${lock.kind}`);
    }
    // Erra até acabar o tempo.
    while (escape().phase === 'searching') {
      const { step, lock } = escape();
      const values = { code: [0, 0, 0, 0], order: [0, 0, 0, 0], sum: [0, 0], doors: [0] }[
        lock.kind
      ];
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
      else await press(`.cross .to${option}`);
      await sleep(130);
    }
    await stage('maze-reveal');
    await endGame();

    // Sem Palavras: os números ficam só nos aparelhos. Alguém joga cedo demais, e o resto acaba junto.
    await play('silent');
    await stage('silent-playing');
    assert(
      (await panel.evaluate(`document.querySelectorAll('.card').length`)) === 0,
      'a number leaked to the panel',
    );
    const numbers = [
      ...bots.map((bot) => ({ bot, value: bot.room.game.yourCards[0] })),
      {
        bot: null,
        value: Number(
          await device.evaluate(`document.querySelector('.play-card strong').innerText`),
        ),
      },
    ].sort((a, b) => a.value - b.value);
    for (const { bot, value } of numbers.slice(-2)) {
      if (bot)
        bot.send({ type: 'game.action', action: { type: 'choose', round: 1, option: value } });
      else await press('.play-card');
      if (value === numbers.at(-1).value) break;
      await panel.waitFor(`document.querySelectorAll('.card').length === 1`);
      await stage('silent-playing');
      // A mão mais cheia e a pilha inteira, como no fim do jogo.
      const { game } = bots[0].room;
      const pile = game.players.slice(0, 6).map((playerId, i) => ({ playerId, value: 100 - i }));
      const room = { ...bots[0].room, game: { ...game, round: 4, pile } };
      await show(panel, { ...room, you: null });
      await show(device, {
        ...room,
        you: 'p1',
        game: { ...room.game, yourCards: [97, 98, 99, 100] },
      });
      await device.waitFor(`!!document.querySelector('.rest')`);
      await stage('silent-playing', undefined, 'silent-full');
      // O aparelho volta para a mão de verdade.
      const last = numbers.at(-1);
      const yourCards = last.bot ? [] : [last.value];
      await show(device, { ...bots[0].room, you: 'p1', game: { ...game, yourCards } });
    }
    await stage('silent-reveal');
    await endGame();

    // Três jogos de decisão: o estado mais cheio de cada um também precisa caber
    await play('cave');
    await stage('cave-choosing');
    await autoplay('.doors .option:not(:disabled)');
    await stage('cave-showing');
    const cave = await pause();
    const gems = Array.from({ length: 15 }, (_, i) => ({ kind: 'gems', value: 20 + i, left: 1 }));
    const traps = [0, 1, 2, 3, 4, 2].map((trap) => ({ kind: 'trap', trap }));
    const banks = cave.players.map((playerId) => ({ playerId, gems: 188 }));
    const path = [...gems, ...traps];
    await showGame({ ...cave, phase: 'reveal', path, banks, cursed: true });
    await stage('cave-reveal');
    await resume();

    await play('bridge');
    await stage('bridge-choosing');
    await autoplay('.panes .option:not(:disabled)');
    await stage('bridge-showing');
    const bridge = await pause();
    const walkers = bridge.walkers.map((walker) => ({ ...walker, row: 3, side: 1, fell: true }));
    await showGame({ ...bridge, phase: 'showing', walkers });
    await stage('bridge-showing', undefined, 'bridge-crowded');
    const arrived = bridge.walkers.map((walker, i) => ({
      ...walker,
      row: i < 3 ? 8 : i % 8,
      place: i < 3 ? i + 1 : null,
    }));
    await showGame({ ...bridge, phase: 'reveal', walkers: arrived });
    await stage('bridge-reveal');
    await resume();

    await play('unique');
    await stage('unique-choosing');
    await autoplay('.numbers .option:not(:disabled)');
    await stage('unique-reveal');
    const unique = await pause();
    const picks = unique.players.map((id, i) => ({
      number: unique.max - i,
      players: [id],
      points: 10 * (unique.max - i),
    }));
    await showGame({ ...unique, phase: 'reveal', picks, yourPick: unique.max });
    await stage('unique-reveal', undefined, 'unique-full');
    await resume();

    // Tabuleiros: um toque escolhe a peça e outro o destino. O fim vem montado, com a sala cheia de partidas.
    for (const id of ['chess', 'checkers', 'reversi']) {
      await play(id);
      await stage(`${id}-playing`);
      await autoplay('mv-table-board .goal, mv-table-board button');
      // O estado novo pode chegar às páginas antes de chegar ao robô.
      const board = () => bots[0].room.game?.boards.find(({ players }) => players.includes(you));
      const you = bots[0].room.players.find((player) => player.host).id;
      while (!(board()?.moves >= 6)) await sleep(100);
      const table = bots[0].room.game;
      await device.evaluate('clearInterval(window.autoplay)');
      for (const bot of bots) bot.waits = true;
      await sleep(300);
      const boards = table.boards.map((item, index) => ({
        ...item,
        turn: item.players.includes(you) ? item.players.indexOf(you) : item.turn,
        alert: true,
        result: index % 2 ? (index % 3 ? 'draw' : 1) : null,
      }));
      await showGame({ ...table, boards });
      await stage(`${id}-playing`, undefined, `${id}-alert`);
      await showGame({
        ...table,
        phase: 'reveal',
        boards: boards.map((item) => ({ ...item, result: item.result ?? 0 })),
      });
      await stage(`${id}-reveal`);
      await resume();
    }
  }
  const act = (bot, action) => bot.send({ type: 'game.action', action });
  const hold = (waits) => {
    isHeld = waits;
    if (!waits)
      for (const page of [panel, device])
        void page.evaluate(`{
          window.isHeld = false;
          if (window.heldState) window.lastSocket.onmessage(window.heldState);
          window.heldState = null;
        }`);
    for (const bot of bots) {
      bot.waits = waits;
      if (!waits) bot.play(bot.room.game);
    }
  };
  /** O mesmo estado nas duas telas, com o que só o aparelho recebe. */
  const showBoth = async (game, yours) => {
    await show(panel, { ...bots[0].room, you: null, game });
    await show(device, { ...bots[0].room, you: 'p1', game: { ...game, ...yours } });
  };

  const mine = (game) =>
    game.seats.map((seat, index) => (index ? seat : { ...seat, playerId: 'p1' }));
  /** Troca os lugares para o dono ser o primeiro, sem repetir ninguém. */
  const hostFirst = (game) => {
    const [first] = game.seats;
    const others = game.seats.map((seat) =>
      seat.playerId === 'p1' ? { ...seat, playerId: first.playerId } : seat,
    );
    return mine({ seats: others });
  };

  const face = (rank, suit) => ({ rank, suit });
  if (isPart(8)) {
    // As mesas de cartas mais novas
    const heart = (rank) => ({ rank, suit: 1 });
    hold(true);
    await play('bids');
    await stage('bids-bidding');
    hold(false);
    await stage('bids-trick', 60_000);
    const bids = await freeze();
    const called = bids.players.map((playerId, i) => ({ playerId, bid: i % 4 }));
    await showGame({
      ...bids,
      phase: 'playing',
      bids: called,
      takerId: null,
      turn: bids.players[0],
      trick: bids.players.slice(1).map((playerId, i) => ({ playerId, card: heart(2 + i) })),
      yourHand: [2, 4, 6, 8, 10, 12, 14].map(heart),
      options: [0, 1],
    });
    await stage('bids-playing', undefined, 'bids-full');
    await showGame({
      ...bids,
      phase: 'reveal',
      bids: called,
      turn: null,
      trick: [],
      yourHand: [],
      seats: bids.seats.map((seat, place) => ({ ...seat, cards: 0, score: 2, place })),
    });
    await stage('bids-reveal');
    await resume();

    await play('sevenhalf');
    await stage('sevenhalf-playing');
    await stage('sevenhalf-reveal', 60_000);
    const seven = await freeze();
    const long = [14, 14, 14, 11, 11, 12, 12, 13].map(heart);
    await showGame({
      ...seven,
      phase: 'playing',
      hands: seven.hands.map((hand, i) => ({
        ...hand,
        cards: i % 2 ? [null, ...long.slice(1)] : long,
        total: i % 2 ? null : 5.5,
        status: 'playing',
        points: null,
      })),
    });
    await stage('sevenhalf-playing', undefined, 'sevenhalf-full');
    await resume();

    hold(true);
    await play('trumps');
    await stage('trumps-calling');
    hold(false);
    await stage('trumps-showing', 60_000);
    const trumps = await freeze();
    const zoo = { ...trumps, yourHand: [32, 30, 29, 27, 28], yourPick: null };
    await showGame({
      ...zoo,
      phase: 'calling',
      stat: null,
      callerId: bots[0].room.players.find((player) => player.host).id,
      seats: trumps.seats.map((seat) => ({ ...seat, animal: null, isBest: false })),
    });
    await stage('trumps-calling', undefined, 'trumps-yours');
    await showGame({ ...zoo, phase: 'choosing', stat: 0 });
    await stage('trumps-choosing', undefined, 'trumps-full');
    await showGame({ ...zoo, phase: 'reveal' });
    await stage('trumps-reveal');
    await resume();

    hold(true);
    await play('escopa');
    await stage('escopa-playing');
    const escopa = await freeze();
    const sevens = [7, 6, 5, 4, 3, 2, 14, 11, 12, 13].map((rank, i) => ({ rank, suit: i % 4 }));
    const owner = bots[0].room.players.find((player) => player.host).id;
    const full = escopa.boards.map((board) => ({
      ...board,
      turn: Math.max(0, board.players.indexOf(owner)),
      table: sevens,
      taken: [14, 12],
      points: [3, 1],
      last: { side: 0, card: heart(7), taken: [heart(5), heart(3)], isSweep: true },
    }));
    const plays = [
      { card: 0, takes: [7] },
      { card: 0, takes: [1, 5] },
      { card: 0, takes: [2, 4] },
      { card: 1, takes: [] },
    ];
    await showGame({ ...escopa, boards: full, yourHand: [heart(7), heart(2)], yourPlays: plays });
    // A mão montada tem duas cartas: antes dela, o toque cairia em uma carta da partida de verdade.
    await device.waitFor(`document.querySelectorAll('.hand button').length === 2`);
    await press('.hand .takes');
    await device.waitFor(`document.querySelectorAll('.picks button').length === 3`);
    await stage('escopa-playing', undefined, 'escopa-full');
    await showGame({
      ...escopa,
      phase: 'reveal',
      remainingMs: 7_000,
      boards: full.map((board, i) => ({ ...board, table: [], result: i % 2 })),
    });
    await stage('escopa-reveal');
    await resume();
  }

  if (isPart(7)) {
    // Jogos da sala inteira ao mesmo tempo e tabuleiros para todos
    // Os robôs sentam no mesmo instante: esperam a tela ser conferida.
    hold(true);
    await play('chairs');
    await stage('chairs-dancing');
    await stage('chairs-sitting');
    hold(false);
    await stage('chairs-showing');
    const chairs = await freeze();
    const seated = chairs.players.map((playerId, spot) => ({ playerId, spot }));
    await showGame({
      ...chairs,
      phase: 'sitting',
      alive: chairs.players,
      places: [],
      count: 12,
      chairs: seated,
    });
    await stage('chairs-sitting', undefined, 'chairs-full');
    const places = chairs.players.map((playerId, i) => ({ playerId, place: i + 1 }));
    await showGame({
      ...chairs,
      phase: 'reveal',
      alive: chairs.players.slice(0, 1),
      places,
      chairs: [],
    });
    await stage('chairs-reveal');
    await resume();

    await play('statue');
    await stage('statue-green');
    await stage('statue-turning');
    await stage('statue-red');
    const statue = await freeze();
    const runners = statue.players.map((playerId, i) => ({
      playerId,
      progress: i < 3 ? 100 : i * 8,
      running: false,
      caught: false,
      place: i < 3 ? i + 1 : null,
    }));
    await showGame({ ...statue, phase: 'reveal', runners });
    await stage('statue-reveal');
    await resume();

    await play('cups');
    await stage('cups-showing');
    await stage('cups-mixing');
    await stage('cups-choosing');
    await press('mv-cups-table button');
    await stage('cups-reveal');
    const cups = await freeze();
    const bets = cups.players.map((playerId, i) => ({ playerId, option: i % 5, points: 100 }));
    await showGame({
      ...cups,
      phase: 'reveal',
      cups: 5,
      swaps: [],
      start: 2,
      ball: 2,
      picks: bets,
    });
    await stage('cups-reveal', undefined, 'cups-full');
    await resume();

    await play('slap');
    await stage('slap-playing');
    await stage('slap-showing', 60_000);
    const slap = await freeze();
    const slapped = slap.players.map((playerId, i) => ({
      playerId,
      reactionMs: 210 + i * 35,
      points: 10,
    }));
    await showGame({ ...slap, phase: 'showing', result: slapped });
    await stage('slap-showing', undefined, 'slap-full');
    await resume();

    // Tabuleiros da sala inteira: o fim vem montado, com todas as cores.
    for (const [id, target] of [
      ['mines', 'mv-mines-board button:not(:disabled)'],
      ['dots', 'mv-dots-board .target'],
    ]) {
      await play(id);
      await stage(`${id}-playing`);
      const { step } = bots[0].room.game;
      await device.waitFor(`!!document.querySelector('${target}')`, 90_000);
      await device.evaluate(
        `document.querySelector('${target}').dispatchEvent(new MouseEvent('click', { bubbles: true }))`,
      );
      while (bots[0].room.game.step <= step + 1) await sleep(100);
      const game = await freeze();
      const { players } = game;
      const owners = Array.from({ length: 100 }, (_, i) => (i * 7) % players.length);
      const full =
        id === 'mines'
          ? { cells: owners.map((owner, i) => (i % 5 ? (i % 9) % 6 : 9 + owner)), left: 0 }
          : { lines: owners.slice(0, 60), boxes: owners.slice(0, 25) };
      const totals = players.map((playerId, i) => ({ playerId, count: i }));
      await showGame({ ...game, ...full, phase: 'reveal', turn: null, totals });
      await stage(`${id}-reveal`);
      await resume();
    }

    await play('snakes');
    await stage('snakes-waiting');
    await stage('snakes-moving');
    const snakes = await freeze();
    const paths = snakes.players.map((playerId, i) => ({
      playerId,
      path: [i * 32 + 2, i * 32 + 20 + i],
      heading: 1,
      place: i ? 2 : 1,
    }));
    await showGame({ ...snakes, phase: 'reveal', snakes: paths });
    await stage('snakes-reveal');
    await resume();

    await play('greed');
    await stage('greed-playing');
    await stage('greed-reveal', 60_000);
    const greed = await freeze();
    const seats = greed.seats.map((seat, i) => ({
      ...seat,
      dice: [1, 2, 3, 4, 5, 6],
      kept: [true, false, false, false, true, false],
      pot: 1_250,
      total: 12_350 - i * 50,
      state: ['rolling', 'stopped', 'bust'][i % 3],
    }));
    await showGame({ ...greed, phase: 'playing', seats });
    await stage('greed-playing', undefined, 'greed-full');
    await showGame({ ...greed, phase: 'reveal', round: greed.rounds, seats });
    await stage('greed-reveal', undefined, 'greed-over');
    await resume();

    await play('letters');
    await stage('letters-playing');
    while (!bots[0].room.game.last) await sleep(100);
    const letters = await freeze();
    const you = bots[0].room.players.find((player) => player.host).id;
    const spoken = {
      ...letters.last,
      playerId: letters.players[1],
      word: 'Constantinopolitana 1234',
    };
    await showGame({ ...letters, turn: you, last: spoken, vetoes: letters.players.slice(2, 6), canVeto: true }); // prettier-ignore
    await stage('letters-playing', undefined, 'letters-yours');
    const ranked = letters.players.map((playerId, i) => ({ playerId, place: i + 1 }));
    await showGame({ ...letters, phase: 'reveal', turn: null, places: ranked });
    await stage('letters-reveal');
    await resume();
  }

  if (isPart(2)) {
    // Quatro em Linha: todas as duplas ao mesmo tempo
    for (const bot of bots) bot.waits = true;
    await play('four');
    await stage('four-playing');
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('mv-four-board button:not(:disabled)')?.click(), 300)`,
    );
    await stage('four-reveal', 90_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Conquista: quem acerta escolhe uma casa do mapa
    await play('conquest');
    await stage('conquest-playing');
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.options .option:not(:disabled)')?.click(), 400)`,
    );
    await device.waitFor(`!!document.querySelector('mv-territory .target')`, 60_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await stage('conquest-playing', undefined, 'conquest-map');
    // Um robô pode tomar a casa no mesmo instante: insiste até o mapa fechar.
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('mv-territory .target')?.click(), 300)`,
    );
    await device.waitFor(`!document.querySelector('mv-territory')`);
    await device.evaluate('clearInterval(window.autoplay)');
    // Ninguém mais joga: a última jogada a caminho não pode trocar o estado montado.
    for (const bot of bots) bot.waits = true;
    await sleep(500 + Math.max(...bots.map((bot) => bot.room.game.lockedMs)));
    for (const [page, you] of [
      [panel, null],
      [device, 'p1'],
    ])
      await show(page, {
        ...bots[0].room,
        you,
        game: { ...bots[0].room.game, phase: 'reveal', winner: 1, challenge: null, targets: [] },
      });
    await stage('conquest-reveal');
    for (const bot of bots) bot.waits = false;
    await endGame();

    // Duelo: o aparelho aposta ou duela, conforme o sorteio. As outras telas vêm de estados montados.
    if (PLAYERS > 2) {
      hold(true);
      await play('duel');
      await stage('duel-betting');
      const { game: duel } = bots[0].room;
      const rivals = duel.players.filter((id) => id !== 'p1');
      await showBoth({ ...duel, duelists: [rivals[0], rivals[1]] });
      await device.waitFor(`document.querySelectorAll('.stack .option').length === 2`);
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
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.hands .option:not(:disabled):nth-child(' + (1 + Math.floor(Math.random() * 3)) + ')')?.click(), 300)`,
    );
    await stage('rps-showing');
    await device.evaluate('clearInterval(window.autoplay)');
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
        !(await panel.evaluate(`!!document.querySelector('.owner-bomb')`)),
        'the colors leaked to the panel',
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
      await device.waitFor(`!!document.querySelector('.counts')`);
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
      await device.waitFor(`!!document.querySelector('.word:not(:disabled)')`);
      await stage('spies-guessing');
      await showBoth({ ...spies(), phase: 'reveal', words, winner: 1 });
      await stage('spies-reveal');
      await endGame();
    }

    // Pane na Nave: cada um lê a sua ordem, e o dono da peça cumpre
    await play('ship');
    await stage('ship-playing');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.order')`)),
      'an order leaked to the panel',
    );
    const ship = () => bots[0].room.game;
    /** Os bots cumprem o que está no painel deles, até o setor acabar. */
    const started = Date.now();
    while (ship().phase === 'playing' && Date.now() - started < 60_000) {
      const { round } = ship();
      const order = bots.map((bot) => bot.room.game.order).filter(Boolean);
      const deviceOrder = await device.evaluate(
        `document.querySelector('.order strong')?.innerText ?? ''`,
      );
      for (const bot of bots)
        bot.room.game.controls.forEach((control, index) => {
          const asked = order.find((item) => item.name === control.name);
          const level = [1, 2, 3, 4].find((item) => deviceOrder === t.shipSet(control.name, item));
          const isAsked = asked || level || deviceOrder === t.shipPress(control.name);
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

    // Minigolfe: arrasta para mirar e taca. Os outros esperam para a mira ficar na tela.
    for (const bot of bots) bot.waits = true;
    await play('golf');
    await device.waitFor(`document.querySelector('.field.live')`);
    await device.evaluate(`{
      const field = document.querySelector('.field');
      const send = (type, x, y) => field.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
      field.setPointerCapture = () => {};
      send('pointerdown', 200, 200);
      send('pointermove', 120, 230);
      send('pointerup', 120, 230);
    }`);
    await stage('golf-aiming');
    await press('.putt');
    await device.waitFor(`!document.querySelector('.field.live')`);
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await stage('golf-rolling');
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.putt')?.click(), 200)`,
    );
    await stage('golf-reveal');
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Truco: o pedido no painel e a resposta no aparelho
    hold(true);
    await play('truco');
    await stage('truco-playing');
    const truco = bots[0].room.game;
    const hot = truco.tables.map((table, index) => ({
      ...table,
      phase: index ? 'hand' : 'raised',
      turn: null,
      waiting: index ? null : 0,
      vira: face(6, 0),
      manilha: 7,
      plays: table.seats.map((playerId, seat) => ({ playerId, card: face(12 - seat, seat) })),
      tricks: [0, null],
      score: [11, 9],
      stake: 9,
      raise: index ? null : 12,
      result: index ? { team: 1, points: 12, ran: true } : null,
    }));
    const [caller] = hot[0].seats;
    const own = { yourHand: [face(7, 2), face(3, 1), face(10, 3)], partnerHand: [], canRaise: 12 };
    await show(panel, { ...bots[0].room, you: null, game: { ...truco, tables: hot } });
    await show(device, { ...bots[0].room, you: caller, game: { ...truco, tables: hot, ...own } });
    await device.waitFor(`document.querySelectorAll('.answers button').length === 2`);
    await stage('truco-playing', undefined, 'truco-raised');
    const eleven = hot.map((table) => ({ ...table, phase: 'eleven', waiting: 0, raise: null }));
    await show(panel, { ...bots[0].room, you: null, game: { ...truco, tables: eleven } });
    await show(device, {
      ...bots[0].room,
      you: caller,
      game: { ...truco, tables: eleven, ...own, canRaise: null, partnerHand: own.yourHand },
    });
    await stage('truco-playing', undefined, 'truco-eleven');
    const over = hot.map((table) => ({ ...table, phase: 'over', waiting: null, score: [12, 9] }));
    const ended = { ...truco, phase: 'reveal', tables: over, remainingMs: 8_000 };
    await show(panel, { ...bots[0].room, you: null, game: ended });
    await show(device, { ...bots[0].room, you: caller, game: { ...ended, yourHand: [] } });
    await stage('truco-reveal');
    // De volta ao dono: se a vez for dele, a sala não manda um estado novo tão cedo.
    await showOnDevice({ ...bots[0].room, you: 'p1' });
    hold(false);
    await endGame();

    // Pôquer: a mesa cheia no painel, a mão e as apostas no aparelho
    hold(true);
    await play('poker');
    await stage('poker-playing');
    const poker = bots[0].room.game;
    const river = [face(10, 1), face(10, 2), face(14, 0), face(2, 3), face(13, 1)];
    const moves = ['call', 'raise', 'fold', 'allin', 'check', 'blind'];
    const seats = poker.seats.map((seat, index) => ({
      ...seat,
      chips: 1_230 + index,
      loan: index ? 0 : 1_500,
      bet: 880,
      isOut: index % 6 === 2,
      move: moves[index % 6],
    }));
    const [first] = seats;
    const full = {
      ...poker,
      community: river,
      pot: 10_560,
      seats,
      turn: first.playerId,
      yourHand: [face(10, 0), face(10, 3)],
      yourRank: 7,
      options: { call: 880, raises: [1_760, 9_990, 12_000], max: 12_000 },
    };
    await show(panel, {
      ...bots[0].room,
      you: null,
      game: { ...full, yourHand: [], options: null },
    });
    await show(device, { ...bots[0].room, you: first.playerId, game: full });
    await device.waitFor(`document.querySelectorAll('.moves button').length === 5`);
    await stage('poker-playing', undefined, 'poker-full');
    const shown = {
      ...full,
      phase: 'reveal',
      turn: null,
      options: null,
      seats: seats.map((seat, index) => ({
        ...seat,
        cards: seat.isOut ? null : [face(10, index % 4), face(9, 3)],
        rank: seat.isOut ? null : index % 9,
        won: index % 5 ? 0 : 10_560,
      })),
    };
    await show(panel, { ...bots[0].room, you: null, game: { ...shown, yourHand: [] } });
    await show(device, { ...bots[0].room, you: first.playerId, game: shown });
    await stage('poker-reveal');
    // De volta ao dono: se a vez for dele, a sala não manda um estado novo tão cedo.
    await showOnDevice({ ...bots[0].room, you: 'p1' });
    hold(false);
    await endGame();

    // Dominó: a mesa no painel e a mão no aparelho
    hold(true);
    await play('domino');
    await stage('domino-playing');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.hand')`)),
      'the hand of someone leaked to the panel',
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
    await device.waitFor(`document.querySelectorAll('.tile.fits').length === 5`);
    await stage('domino-playing', undefined, 'domino-full');
    await press('.tile.fits');
    await device.waitFor(`document.querySelectorAll('.sides .option').length === 2`);
    await stage('domino-playing', undefined, 'domino-sides');
    await showBoth(
      { ...domino, chain, phase: 'reveal', winner: 'p1', blocked: true },
      { yourHand: [] },
    );
    await stage('domino-reveal');
    // A partida de verdade: o aparelho joga a primeira peça que serve.
    const { step: firstStep } = bots[0].room.game;
    await device.evaluate(
      `window.autoplay = setInterval(() => (document.querySelector('.sides .option') ?? document.querySelector('.tile.fits'))?.click(), 200)`,
    );
    await show(device, { ...bots[0].room, you: 'p1' });
    hold(false);
    while (bots[0].room.game.step < firstStep + PLAYERS + 1) await sleep(50);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Corrida Maluca: quem repete o número anda menos, e os bonecos andam no painel
    hold(true);
    await play('race');
    await stage('race-choosing');
    const position = `[...document.querySelectorAll('.token')].map((item) => item.style.transform).join()`;
    const atStart = await panel.evaluate(position);
    await press('.numbers .option:nth-child(5)');
    await device.waitFor(`!!document.querySelector('.numbers [aria-pressed="true"]')`);
    // Dá para trocar enquanto os outros escolhem.
    await press('.numbers .option:nth-child(4)');
    await device.waitFor(
      `document.querySelector('.numbers .option:nth-child(4)').getAttribute('aria-pressed') === 'true'`,
    );
    assert(
      !(await panel.evaluate(`!!document.querySelector('.picks strong')`)),
      'a secret number leaked to the panel',
    );
    hold(false);
    await stage('race-moving');
    await panel.waitFor(`${position} !== ${JSON.stringify(atStart)}`);
    for (const bot of bots) bot.waits = true;
    while (bots[0].room.game.phase !== 'choosing') await sleep(50);
    const { game: race } = bots[0].room;
    const crowdAt = (cell) =>
      race.players.map((playerId, i) => ({ playerId, cell: i % 3 ? cell : 27 }));
    await showBoth({ ...race, phase: 'reveal', frames: [crowdAt(26)], winners: ['p1'] });
    await stage('race-reveal');
    await endGame();

    // Sumô: três passos no aparelho, e a plataforma encolhe no painel
    await play('sumo');
    await stage('sumo-planning');
    await press('.to0');
    await press('.to1');
    await stage('sumo-planning', undefined, 'sumo-half');
    await press('.to4');
    await device.waitFor(`!document.querySelector('.cross')`);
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

    // Batalha Naval: o painel e o outro time não recebem os navios de pé
    await play('fleet');
    await stage('fleet-aiming');
    assert(
      !(await panel.evaluate(`!!document.querySelector('mv-sea .ship')`)),
      'a ship leaked to the panel',
    );
    assert(
      (await device.evaluate(`document.querySelectorAll('mv-sea .ship').length`)) === 11,
      'the device must see only its own ships',
    );
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('mv-sea button:not(:disabled):last-child, mv-sea button:not(:disabled)')?.click(), 150)`,
    );
    await device.waitFor(`!document.querySelector('mv-sea button:not(:disabled)')`);
    await stage('fleet-aiming', undefined, 'fleet-aimed');
    hold(false);
    await stage('fleet-showing');
    await device.evaluate('clearInterval(window.autoplay)');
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

    // Magnata: a cidade no painel, e o dinheiro de cada um no aparelho
    hold(true);
    await play('tycoon');
    await stage('tycoon-choosing');
    await press('.steps .option');
    await device.waitFor(`!!document.querySelector('.steps [aria-pressed="true"]')`);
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
    await device.waitFor(`!!document.querySelector('.steps .buy')`);
    await stage('tycoon-buying');
    await showBoth({ ...tycoon, phase: 'moving' }, { yourMoney: 305, yourChange: 60 });
    await stage('tycoon-moving', undefined, 'tycoon-rents');
    await showBoth({ ...tycoon, phase: 'reveal' }, { yourMoney: 305, yourChange: 0 });
    await stage('tycoon-reveal');
    await endGame();

    // Leilão: a pista e o lance são secretos até o fim
    await play('auction');
    await stage('auction-bidding');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.secret')`)),
      'a clue leaked to the panel',
    );
    await press('.changes .option:last-child');
    await device.waitFor(`document.querySelector('.bid').innerText.trim() === '25'`);
    await stage('auction-bidding', undefined, 'auction-bid');
    await tap(t.auctionBid(25));
    await device.waitFor(`!document.querySelector('.bid')`);
    hold(false);
    await stage('auction-reveal');
    await endGame();

    // Detetive: cada um risca as próprias cartas, e o painel só mostra as salas
    hold(true);
    await play('detective');
    await stage('detective-choosing');
    assert(
      (await device.evaluate(`document.querySelectorAll('.known').length`)) === 3,
      'three cards',
    );
    await tap(t.detectiveAccuse);
    for (const column of [1, 2]) await press(`.column:nth-child(${column}) button:not(.known)`);
    await stage('detective-choosing', undefined, 'detective-accusing');
    await tap(t.detectiveCancel);
    await press('.rooms .option');
    await device.waitFor(`!document.querySelector('.rooms')`);
    hold(false);
    await stage('detective-moving');
    for (const bot of bots) bot.waits = true;
    while (bots[0].room.game.phase === 'moving') await sleep(50);
    const { game: mansion } = bots[0].room;
    await showBoth({ ...mansion, wrong: mansion.players }, { yourChoice: null });
    await stage('detective-choosing', undefined, 'detective-wrong');
    await showBoth({
      ...mansion,
      phase: 'reveal',
      solution: [5, 11, 13],
      winners: mansion.players,
    });
    await stage('detective-reveal');
    await endGame();

    // Caça ao Tesouro: as pistas só nos aparelhos, e a casa mais votada é cavada
    await play('treasure');
    await stage('treasure-searching');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.facts')`)),
      'a clue leaked to the panel',
    );
    const land = `[...document.querySelectorAll('mv-island button:not(:disabled)')]`;
    await device.evaluate(`${land}[0].click()`);
    await device.waitFor(`!!document.querySelector('mv-island .yours')`);
    await stage('treasure-searching', undefined, 'treasure-voted');
    hold(false);
    // A casa cavada é a errada ou, com sorte, a do tesouro.
    await panel.waitFor(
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
  }
  if (isPart(5)) {
    // Burro: a mão no aparelho, a corrida para bater e as letras
    hold(true);
    await play('donkey');
    await stage('donkey-passing');
    const donkey = bots[0].room.game;
    const nines = [0, 1, 2, 3].map((suit) => ({ suit, rank: 9 }));
    const letters = donkey.seats.map((seat, index) => ({ ...seat, letters: index % 7 }));
    await showBoth({ ...donkey, phase: 'slamming', remainingMs: 5_000, seats: letters, slams: donkey.seats.map(({ playerId }) => playerId).filter((id) => id !== 'p1').slice(0, 4) }, { yourHand: nines }); // prettier-ignore
    await device.waitFor(`!!document.querySelector('.urgent')`);
    await stage('donkey-slamming');
    await showBoth({ ...donkey, phase: 'reveal', remainingMs: 7_000, seats: letters, slams: donkey.seats.map(({ playerId }) => playerId), loserId: donkey.seats.at(-1).playerId, winnerHand: nines }, { yourHand: nines }); // prettier-ignore
    await stage('donkey-reveal');
    hold(false);
    await endGame();

    // Bingo: a cartela tocada, muitas bolas no painel e as três cartelas premiadas
    hold(true);
    await play('bingo');
    await stage('bingo-playing');
    const bingo = bots[0].room.game;
    const line = [10, 11, 12, 13, 14];
    const drawn = Array.from({ length: 40 }, (_, index) => ((index * 7) % 75) + 1);
    const standing = bingo.seats.map((seat, index) => ({ ...seat, marks: [12, ...line.filter((cell) => cell !== 12).slice(index % 5), 3, 7], missing: index % 5, place: index % 5 ? null : 0 })); // prettier-ignore
    await showBoth({ ...bingo, balls: drawn, seats: standing.map((seat) => (seat.playerId === 'p1' ? { ...seat, place: null, missing: 0 } : seat)) }, { yourMarks: [...line, 3, 7] }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.cells button').length === 25`);
    await stage('bingo-playing', undefined, 'bingo-line');
    const card = bots[0].room.game.yourCard;
    await showBoth({ ...bingo, phase: 'reveal', remainingMs: 9_000, balls: drawn, seats: standing, winners: bingo.seats.slice(0, 3).map(({ playerId }) => ({ playerId, card, line })) }, {}); // prettier-ignore
    await stage('bingo-reveal');
    hold(false);
    await endGame();

    // Forca: uma letra de verdade no aparelho, a palavra mais comprida e o fim
    hold(true);
    await play('hangman');
    await stage('hangman-answering');
    await press('.keys button');
    await device.waitFor(`!!document.querySelector('.keys button:disabled')`);
    const hangman = bots[0].room.game;
    const gallows = hangman.boards.map((board, index) => ({ ...board, misses: index % 7, found: index % 7 === 6 ? 4 : 11 })); // prettier-ignore
    const long = [...'ESTROGONOFE'];
    await showBoth({ ...hangman, length: 11, boards: gallows.map((board) => (board.playerId === 'p1' ? { ...board, misses: 4, found: 6 } : board)) }, { yourWord: long.map((letter, index) => (index % 2 ? null : letter)), yourLetters: [0, 4, 14] }); // prettier-ignore
    await stage('hangman-answering', undefined, 'hangman-long');
    await showBoth({ ...hangman, phase: 'reveal', remainingMs: 8_000, length: 11, word: long.join(''), boards: gallows.map((board, index) => ({ ...board, timeMs: 21_400, points: index % 7 === 6 ? 0 : 130 })) }, { yourWord: long.map((letter, index) => (index % 3 ? null : letter)) }); // prettier-ignore
    await stage('hangman-reveal');
    hold(false);
    await endGame();

    // Trilha: a hora de tirar uma peça, o tabuleiro cheio e o fim
    hold(true);
    await play('mill');
    await stage('mill-playing');
    const mill = bots[0].room.game;
    const pieces = [1, 1, 1, 2, 0, 2, 0, 1, 2, 1, 0, 2, 1, 0, 2, 0, 1, 2, 1, 0, 2, 1, 0, 0];
    const mills = mill.boards.map((board) => ({ ...board, cells: pieces, hands: [1, 2], mode: 'remove', line: [0, 1, 2], steps: [3, 5, 8, 11].map((cell) => cell * 33), turn: board.players.includes('p1') ? board.players.indexOf('p1') : 0 })); // prettier-ignore
    await showBoth({ ...mill, boards: mills }, {});
    await device.waitFor(`document.querySelectorAll('mv-mill-board button').length === 4`);
    await stage('mill-playing', undefined, 'mill-remove');
    await showBoth({ ...mill, phase: 'reveal', remainingMs: 7_000, boards: mills.map((board, index) => ({ ...board, result: index % 3 ? 1 : 'draw', line: [] })) }, {}); // prettier-ignore
    await stage('mill-reveal');
    hold(false);
    await endGame();

    // Dardos: a mira e o primeiro dardo no aparelho, e o alvo cheio no painel
    await play('darts');
    await stage('darts-throwing');
    const lock = `document.querySelector('app-darts-pad button').click()`;
    await device.waitFor(`!!document.querySelector('app-darts-pad button')`);
    await device.evaluate(lock);
    await sleep(120);
    await device.evaluate(lock);
    await device.waitFor(`document.querySelectorAll('.dart').length === 1`);
    await stage('darts-throwing', undefined, 'darts-first');
    const darts = bots[0].room.game;
    const landed = (at) => ({ x: Math.sin(at) * 85, y: Math.cos(at * 1.7) * 85, score: 60 - at });
    await showBoth({ ...darts, phase: 'reveal', remainingMs: 7_000, seats: darts.seats.map((seat, index) => ({ ...seat, total: 540 - index * 31, darts: [0, 1, 2].map((dart) => landed(index * 3 + dart)) })) }, {}); // prettier-ignore
    await stage('darts-reveal');
    await endGame();

    // Boliche: as duas miras no aparelho, a bola rolando e o placar cheio
    hold(true);
    await play('bowling');
    await stage('bowling-throwing');
    const roll = `document.querySelector('app-bowling-pad button').click()`;
    await device.waitFor(`!!document.querySelector('app-bowling-pad button:not(:disabled)')`);
    await device.evaluate(roll);
    await sleep(120);
    await stage('bowling-throwing', undefined, 'bowling-aim');
    await device.evaluate(roll);
    const bowling = bots[0].room.game;
    const lastBall = () => bots[0].room.game.seats.find((seat) => seat.playerId === 'p1').balls;
    while (!lastBall().length) await sleep(50);
    const pinsUp = (count) => ({ from: 0, to: 3, fallen: Array.from({ length: count }, (_, pin) => pin) }); // prettier-ignore
    await showBoth({ ...bowling, phase: 'reveal', remainingMs: 6_000, seats: bowling.seats.map((seat, index) => ({ ...seat, balls: [pinsUp(index % 3 ? 7 : 10)], frames: [[10], [7, 3], [8, 1], [0, 9], index % 3 ? [7, 2] : [10]], total: 150 - index * 9 })) }, {}); // prettier-ignore
    await sleep(1_200);
    await stage('bowling-reveal');
    hold(false);
    await endGame();

    // Resta Um: um pulo de verdade, desfeito, o tabuleiro cheio e o fim
    hold(true);
    await play('pegs');
    await stage('pegs-playing');
    const spot = (index) => `document.querySelectorAll('mv-pegs-board button')[${index}].click()`;
    await device.evaluate(spot(0));
    await device.waitFor(`!!document.querySelector('mv-pegs-board .target')`);
    await stage('pegs-playing', undefined, 'pegs-chosen');
    const pegs = bots[0].room.game;
    const full = [2, 3, 4, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 37, 38, 39, 44, 45, 46]; // prettier-ignore
    await showBoth({ ...pegs, seats: pegs.seats.map((seat, index) => ({ ...seat, cells: full.slice(index % 6) })) }, { yourSteps: [], canUndo: true, yourStep: 9 }); // prettier-ignore
    await stage('pegs-playing', undefined, 'pegs-stuck');
    await showBoth({ ...pegs, phase: 'reveal', remainingMs: 8_000, seats: pegs.seats.map((seat, index) => ({ ...seat, cells: full.slice(0, 1 + (index % 6)), isDone: true, points: 100 - index * 5 })) }, { yourSteps: [], canUndo: false }); // prettier-ignore
    await stage('pegs-reveal');
    hold(false);
    await endGame();

    // Bisca: a mão só no aparelho, a resposta à carta do rival e o fim
    hold(true);
    await play('briscola');
    await stage('briscola-playing');
    assert(!(await panel.evaluate(`!!document.querySelector('.hand')`)), 'a hand leaked to the panel'); // prettier-ignore
    const briscola = bots[0].room.game;
    const ownSide = (board) => Math.max(0, board.players.indexOf('p1'));
    const tricks = briscola.boards.map((board) => ({ ...board, turn: ownSide(board), points: [47, 38], deck: 12, trick: { side: 1 - ownSide(board), card: face(14, 1) } })); // prettier-ignore
    await showBoth({ ...briscola, boards: tricks }, { yourHand: [face(7, 1), face(2, 3), face(13, 0)] }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.hand button:not(:disabled)').length === 3`);
    await stage('briscola-playing', undefined, 'briscola-reply');
    await showBoth({ ...briscola, phase: 'reveal', remainingMs: 7_000, boards: tricks.map((board, index) => ({ ...board, deck: 0, trick: null, last: { cards: [face(14, 1), face(2, 3)], winner: 1 }, points: [46, 74], result: index % 3 ? 1 : 'draw' })) }, { yourHand: [] }); // prettier-ignore
    await stage('briscola-reveal');
    await showOnDevice({ ...bots[0].room, you: 'p1' });
    hold(false);
    await endGame();
  }
  if (isPart(6)) {
    // Copas: a vaza cheia, a escolha no aparelho e o fim
    hold(true);
    await play('hearts');
    await stage('hearts-playing');
    const hearts = bots[0].room.game;
    const eaters = hostFirst(hearts).map((seat, index) => ({ ...seat, score: index % 6 }));
    const ids = eaters.map(({ playerId }) => playerId);
    const vaza = ids.map((playerId, index) => ({ playerId, card: face(2 + index, 2) }));
    const clubs = [face(5, 2), face(9, 2), face(12, 0), face(3, 1), face(10, 1), face(13, 1), face(14, 1), face(2, 3), face(8, 3), face(13, 3)]; // prettier-ignore
    await showBoth({ ...hearts, seats: eaters, turn: 'p1', trick: vaza.slice(1), lastTrick: { takerId: ids[1], cards: vaza }, yourHand: [], options: [] }, { yourHand: clubs, options: [0, 1] }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.own button:not(:disabled)').length === 2`);
    await stage('hearts-playing', undefined, 'hearts-follow');
    await showBoth({ ...hearts, phase: 'trick', turn: null, seats: eaters, trick: vaza, takerId: ids.at(-1), yourHand: [] }, { yourHand: clubs.slice(1) }); // prettier-ignore
    await stage('hearts-trick');
    await showBoth({ ...hearts, phase: 'reveal', turn: null, trick: [], yourHand: [], seats: eaters.map((seat, place) => ({ ...seat, cards: 0, score: place, place })) }, {}); // prettier-ignore
    await stage('hearts-reveal');
    hold(false);
    await endGame();

    // Duvido: escolher as cartas, julgar e abrir a mentira
    hold(true);
    await play('cheat');
    await stage('cheat-playing');
    const cheat = bots[0].room.game;
    const liars = hostFirst(cheat);
    const crowd = liars.map(({ playerId }) => playerId);
    const many = [2, 4, 5, 7, 7, 9, 10, 11, 12, 13, 13, 14].map((rank, i) => face(rank, i % 4));
    await showBoth({ ...cheat, seats: liars, turn: 'p1', rank: 7, pile: 14, yourHand: [] }, { yourHand: many }); // prettier-ignore
    await device.evaluate(`[...document.querySelectorAll('.own button')].slice(2, 7).forEach((card) => card.click())`); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.own .picked').length === 4`);
    await stage('cheat-playing', undefined, 'cheat-pick');
    const claimed = { ...cheat, seats: liars, turn: null, pile: 18, claim: { playerId: crowd.at(-1), count: 4, rank: 13 }, yourHand: [] }; // prettier-ignore
    await showBoth({ ...claimed, phase: 'doubting', believers: crowd.slice(2, 6) }, { yourHand: many }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.judge button').length === 2`);
    await stage('cheat-doubting');
    await showBoth({ ...claimed, phase: 'opened', pile: 0, believers: crowd.slice(2, 6), result: { cards: [face(13, 0), face(13, 1), face(4, 2), face(13, 3)], doubterId: 'p1', takerId: crowd.at(-1), taken: 18 } }, { yourHand: many }); // prettier-ignore
    await stage('cheat-opened');
    await showBoth({ ...claimed, phase: 'reveal', seats: liars.map((seat, place) => ({ ...seat, cards: place, place })) }, {}); // prettier-ignore
    await stage('cheat-reveal');
    hold(false);
    await endGame();

    // Mico: as cartas viradas do outro, o par e quem ficou com o macaco
    hold(true);
    await play('oldmaid');
    await stage('oldmaid-playing');
    const oldmaid = bots[0].room.game;
    const pairers = hostFirst(oldmaid).map((seat, index) => ({ ...seat, cards: index % 3 ? 5 : 0, place: index % 3 ? null : index / 3 })); // prettier-ignore
    pairers[0] = { ...pairers[0], cards: 4, place: null };
    const [, second, third] = pairers.map(({ playerId }) => playerId);
    const monkey = [face(5, 0), face(0, 0), face(11, 1), face(8, 2)];
    await showBoth({ ...oldmaid, seats: pairers, turn: 'p1', targetId: second, drawn: { playerId: 'p1', fromId: third, isPair: true, card: face(9, 0) }, yourHand: [] }, { yourHand: monkey }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.backs button').length === 5`);
    await stage('oldmaid-playing', undefined, 'oldmaid-draw');
    await showBoth({ ...oldmaid, phase: 'reveal', turn: null, targetId: null, drawn: { playerId: second, fromId: third, isPair: false, card: null }, yourHand: [], seats: pairers.map((seat, index) => ({ ...seat, cards: index ? 0 : 1, place: index ? index - 1 : pairers.length - 1 })) }, { yourHand: monkey.slice(1, 2) }); // prettier-ignore
    await stage('oldmaid-reveal');
    hold(false);
    await endGame();

    // Pife: comprar, descartar com os jogos marcados e a mão que fechou
    hold(true);
    await play('rummy');
    await stage('rummy-playing');
    const rummy = bots[0].room.game;
    const buyers = hostFirst(rummy);
    const nine = [face(7, 0), face(7, 1), face(7, 2), face(4, 3), face(5, 3), face(6, 3), face(2, 0), face(9, 1), face(13, 2)]; // prettier-ignore
    const buying = { ...rummy, seats: buyers, turn: 'p1', pick: 'draw', last: { playerId: buyers.at(-1).playerId, from: 'discard' }, yourHand: [], yourMelds: [] }; // prettier-ignore
    const own = { yourHand: nine, yourMelds: [[0, 1, 2], [3, 4, 5]] }; // prettier-ignore
    await showBoth(buying, own);
    await device.waitFor(`document.querySelectorAll('.piles button').length === 2`);
    await stage('rummy-playing', undefined, 'rummy-draw');
    await showBoth({ ...buying, pick: 'discard' }, { ...own, yourHand: [...nine, face(3, 2)], yourNew: 9 }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.own button:not(:disabled)').length === 10`);
    await stage('rummy-playing', undefined, 'rummy-discard');
    await showBoth({ ...buying, phase: 'reveal', turn: null, winnerMelds: [nine.slice(0, 3), nine.slice(3, 6), [face(11, 1), face(12, 1), face(13, 1)]], seats: buyers.map((seat, place) => ({ ...seat, place, score: Math.max(0, 9 - place) })) }, own); // prettier-ignore
    await stage('rummy-reveal');
    hold(false);
    await endGame();

    // Ludo: o dado no aparelho, a escolha da peça e o fim, com todas as mesas
    hold(true);
    await play('ludo');
    await stage('ludo-playing');
    const ludo = bots[0].room.game;
    const ludoTables = ludo.tables.map((table) => ({
      ...table,
      seats: table.seats.map((seat, index) => ({
        ...seat,
        tokens: [index ? 12 : 41, index ? 12 : 9],
      })),
    }));
    // A mesa do dono, com a vez dele.
    const ludoTable = ludoTables.findIndex(({ seats }) =>
      seats.some(({ playerId }) => playerId === 'p1'),
    );
    const seatOf = (id) => ludoTables[ludoTable].seats.findIndex(({ playerId }) => playerId === id);
    const withOwn = (change) => ludoTables.map((table, index) => (index === ludoTable ? { ...table, ...change } : { ...table, turn: 0, phase: 'moved', die: 4, move: null, options: [] })); // prettier-ignore
    await showBoth({ ...ludo, tables: withOwn({ turn: seatOf('p1'), phase: 'moving', die: 6, options: [0, 1], move: null }) }, {}); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.playable').length === 2`);
    await stage('ludo-playing', undefined, 'ludo-pick');
    await showBoth({ ...ludo, phase: 'reveal', remainingMs: 8_000, tables: ludoTables.map((table) => ({ ...table, phase: 'over', places: table.seats.map((_, seat) => seat) })) }, {}); // prettier-ignore
    await stage('ludo-reveal');
    hold(false);
    await endGame();

    // Mancala: uma jogada de verdade no aparelho e o fim com muitas sementes
    hold(true);
    await play('mancala');
    await stage('mancala-playing');
    const mancala = bots[0].room.game;
    const pits = mancala.boards.map((board, index) => ({
      ...board,
      cells: [12, 0, 1, 3, 15, 2, 10 + index, 0, 1, 2, 3, 4, 5, 13],
      last: 6,
      again: index % 2 === 0,
      captured: index % 2 ? 9 : 0,
      turn: board.players.includes('p1') ? board.players.indexOf('p1') : 0,
    }));
    await showBoth({ ...mancala, boards: pits }, {});
    await device.waitFor(`document.querySelectorAll('.pits button').length === 6`);
    await stage('mancala-playing', undefined, 'mancala-busy');
    await showBoth({ ...mancala, phase: 'reveal', remainingMs: 8_000, boards: pits.map((board, index) => ({ ...board, result: index % 3 ? 1 : 'draw', cells: [0, 0, 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 24] })) }, {}); // prettier-ignore
    await stage('mancala-reveal');
    hold(false);
    await endGame();

    // Pênaltis: o chute e o pulo no aparelho, e todas as cobranças no painel
    await play('penalty');
    await stage('penalty-choosing');
    await device.waitFor(`document.querySelectorAll('.zones button').length === 9`);
    await device.evaluate(`document.querySelectorAll('.zones button')[4].click()`);
    await device.evaluate(`document.querySelectorAll('.zones button')[8].click()`);
    await stage('penalty-reveal');
    const penalty = bots[0].room.game;
    const kinds = ['goal', 'saved', 'missed'];
    await showBoth({ ...penalty, shots: penalty.shots.map((shot, index) => ({ ...shot, kick: [3, 4, 2][index % 3], dive: [2, 1, 0][index % 3], result: kinds[index % 3] })) }, {}); // prettier-ignore
    await sleep(shots ? 1_200 : 0);
    await stage('penalty-reveal', undefined, 'penalty-results');
    await endGame();

    // Presidente: a mesa cheia, a mão com muitos grupos e o fim da rodada
    hold(true);
    await play('president');
    await stage('president-playing');
    const president = bots[0].room.game;
    const lines = hostFirst(president);
    const last = lines.length - 1;
    const ruling = {
      ...president,
      seats: lines.map((seat, index) => ({
        ...seat,
        cards: 18,
        passed: index % 3 === 1,
        last: index,
      })),
      turn: 'p1',
      top: {
        playerId: lines[last].playerId,
        cards: Array.from({ length: 8 }, (_, i) => face(9, i % 4)),
      },
      yourHand: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 2].flatMap((rank) => [
        face(rank, 0),
        face(rank, 1),
      ]),
      yourSwap: {
        playerId: lines[last].playerId,
        gave: [face(3, 0), face(4, 1)],
        got: [face(2, 0), face(14, 1)],
      },
      options: [],
    };
    await showBoth(
      { ...ruling, yourHand: [], yourSwap: null },
      { yourHand: ruling.yourHand, yourSwap: ruling.yourSwap, options: [120] },
    );
    await stage('president-playing', undefined, 'president-full');
    // Com a mesa limpa, o aparelho pergunta quantas cartas.
    await showBoth(
      { ...ruling, top: null, yourHand: [], yourSwap: null },
      { yourHand: ruling.yourHand, options: [0, 1, 8, 9] },
    );
    // Na tela anterior, os grupos estavam desligados: espera a nova.
    await device.waitFor(`!!document.querySelector('.group:not(:disabled)')`);
    await press('.group');
    await device.waitFor(`document.querySelectorAll('.counts button').length === 2`);
    await stage('president-playing', undefined, 'president-lead');
    await showBoth({ ...ruling, phase: 'reveal', turn: null, yourHand: [], yourSwap: null, seats: ruling.seats.map((seat, place) => ({ ...seat, cards: 0, passed: false, place })) }, {}); // prettier-ignore
    await stage('president-reveal');
    hold(false);
    await endGame();

    // General: o aparelho guarda um dado, joga os outros e marca uma linha
    await play('yacht');
    await stage('yacht-playing');
    await press('.die');
    await device.waitFor(`document.querySelector('.die').getAttribute('aria-pressed') === 'true'`);
    // A jogada de outra pessoa manda o estado de novo, e o dado continua guardado.
    await device.evaluate(
      `window.lastSocket.dispatchEvent(new MessageEvent('message', { data: window.lastState }))`,
    );
    await sleep(200);
    assert(
      await device.evaluate(
        `document.querySelector('.die').getAttribute('aria-pressed') === 'true'`,
      ),
      'the move of another player drops the held die',
    );
    await tap(t.yachtRoll(2));
    await device.waitFor(`[...document.querySelectorAll('button')].some((item) => item.innerText.includes(${JSON.stringify(t.yachtRoll(1))}))`); // prettier-ignore
    await press('.line.good');
    await stage('yacht-reveal', 60_000);
    const yacht = bots[0].room.game;
    await showBoth({ ...yacht, round: yacht.rounds, seats: yacht.seats.map((seat, index) => ({ ...seat, line: 6 + (index % 4), gained: 50, total: 240 - index })) }, {}); // prettier-ignore
    await stage('yacht-reveal', undefined, 'yacht-end');
    await endGame();

    // Mentiroso: a aposta no aparelho e os dados abertos no painel
    hold(true);
    await play('liar');
    await stage('liar-playing');
    const liar = bots[0].room.game;
    const table = hostFirst(liar).map((seat, index) => ({
      ...seat,
      count: 5,
      bid: index ? { playerId: seat.playerId, count: 10 + index, face: 2 + (index % 5) } : null,
    }));
    const bid = table.at(-1).bid;
    const betting = { ...liar, seats: table, total: table.length * 5, turn: 'p1', bid };
    await showBoth({ ...betting, yourDice: [] }, { yourDice: [1, 3, 4, 6, 6] });
    await device.waitFor(`document.querySelectorAll('.face').length === 5`);
    await stage('liar-playing', undefined, 'liar-bet');
    const result = { count: 9, doubterId: 'p1', winnerId: 'p1', loserId: bid.playerId };
    await showBoth({ ...betting, phase: 'reveal', turn: null, result, seats: table.map((seat, index) => ({ ...seat, dice: [1, 2, 3 + (index % 4), 6, 6] })), yourDice: [] }, { yourDice: [1, 2, 3, 6, 6] }); // prettier-ignore
    await stage('liar-reveal');
    hold(false);
    await endGame();

    // Porrinha: esconder, dar o palpite entre todos os números e abrir as mãos
    hold(true);
    await play('sticks');
    await stage('sticks-hiding');
    const sticks = bots[0].room.game;
    const circle = hostFirst(sticks).map((seat, index) => ({
      ...seat,
      ready: true,
      guess: index ? index + 9 : null,
      sticks: null,
    }));
    await showBoth({ ...sticks, phase: 'guessing', seats: circle, turn: 'p1', yourSticks: null }, { yourSticks: 2 }); // prettier-ignore
    await device.waitFor(`document.querySelectorAll('.guess').length === ${PLAYERS * 3 + 1}`);
    await stage('sticks-guessing');
    await showBoth({ ...sticks, phase: 'reveal', turn: null, total: 17, seats: circle.map((seat, index) => ({ ...seat, guess: seat.guess ?? 17, sticks: index % 4, points: index ? 0 : 100 })), yourSticks: null }, { yourSticks: 0 }); // prettier-ignore
    await stage('sticks-reveal');
    hold(false);
    await endGame();
  }
  if (isPart(4)) {
    // Frase Premiada: as telas do Blefe, com voto na favorita
    await play('quips');
    await stage('quips-writing');
    await type('lie', 'uma resposta que ninguém esperava ouvir');
    // Quem escreveu e não mandou não perde o texto quando o tempo acaba.
    const { game: quips } = bots[0].room;
    await show(device, { ...bots[0].room, you: 'p1', game: { ...quips, yourLie: null, remainingMs: 1_500 } }); // prettier-ignore
    await stage('quips-voting');
    await device.waitFor(`document.querySelectorAll('.option:disabled').length === 1`);
    await press('.option:not(:disabled)');
    await stage('quips-reveal');
    await endGame();

    // Stop: o rascunho do aparelho vale quando outra pessoa grita
    for (const bot of bots) bot.waits = true;
    await play('stop');
    await stage('stop-writing');
    const { letter, topics } = bots[0].room.game;
    for (const index of topics.keys())
      await type(`answer${index}`, `${index ? letter : letter === 'A' ? 'B' : 'A'}xepa ${index}`);
    assert(await device.evaluate(`!${button('Stop!')}`), 'a wrong letter must not stop the game');
    await sleep(500);
    bots[0].send({
      type: 'game.action',
      action: {
        type: 'answers',
        round: 1,
        values: topics.map(() => `${letter}bacate`),
        stop: true,
      },
    });
    await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(t.stopCalled)})`);
    await stage('stop-reviewing');
    assert(
      (await panel.evaluate('document.body.innerText')).includes(`${letter}xepa 1`),
      'the draft must count',
    );
    await press('.option:not(:disabled)');
    await panel.waitFor(`!!document.querySelector('.entry b')`);
    // Quem recarrega depois de terminar volta ao último tema, e um tema sem respostas não aparece.
    const { room: review } = bots[0];
    const seat = { ...review, you: 'p1' };
    // Só outra rodada reinicia o tema: a rodada 2 faz o papel da tela recarregada.
    const reopen = (game) => showOnDevice({ ...seat, game: { ...review.game, ...game } });
    await device.waitFor(`!!document.querySelector('.option b')`);
    await reopen({
      round: 2,
      done: ['p1'],
      entries: review.game.entries.filter(({ topic }) => topic !== 1),
    });
    await device.waitFor(
      `document.querySelector('.step')?.innerText === '${topics.length - 1}/${topics.length - 1}'`,
    );
    assert(await device.evaluate(`!${button(t.stopDone)}`), 'finished: there is nothing to send');
    await reopen({});
    // Um tema por vez: um toque duplo anda um só, nos dois sentidos.
    const step = (n) => `document.querySelector('.step')?.innerText === '${n}/${topics.length}'`;
    const doubleTap = async (text) => {
      await sleep(DOUBLE_TAP_MS);
      await device.evaluate(
        `(() => { const item = ${button(text)}; item.click(); item.click(); })()`,
      );
      await sleep(DOUBLE_TAP_MS);
    };
    await device.waitFor(step(1));
    await doubleTap(t.stopNext);
    assert(await device.evaluate(step(2)), 'a double tap must not skip a topic');
    // A jogada de outra pessoa não muda o tema de ninguém.
    const option = review.game.entries.findIndex(
      ({ fits, authors }) => fits && !authors.includes(bots[1].room.you),
    );
    const marked = `document.querySelectorAll('.entry b').length`;
    const before = await panel.evaluate(`document.querySelector('.table').innerText`);
    bots[1].send({ type: 'game.action', action: { type: 'choose', round: 1, option } });
    await panel.waitFor(
      `${marked} && document.querySelector('.table').innerText !== ${JSON.stringify(before)}`,
    );
    await sleep(DOUBLE_TAP_MS);
    assert(await device.evaluate(step(2)), 'the move of another player must not change the topic');
    await tap(t.stopNext);
    await device.waitFor(step(3));
    await doubleTap(t.back);
    assert(await device.evaluate(step(2)), 'a double tap must not go back two topics');
    for (let topic = 3; topic <= topics.length; topic++) {
      await sleep(DOUBLE_TAP_MS);
      await tap(t.stopNext);
      await device.waitFor(step(topic));
    }
    await sleep(DOUBLE_TAP_MS);
    await tap(t.stopDone);
    for (const bot of bots) bot.send({ type: 'game.action', action: { type: 'seen' } });
    await stage('stop-reveal');
    await endGame();

    // Quatro Grupos: escolher, errar e acabar as chances
    await play('groups');
    await stage('groups-playing');
    // Um grupo pode sair por sorte: tenta até as chances acabarem.
    for (let attempt = 0; attempt < 12; attempt++) {
      if (!(await device.evaluate(`!!document.querySelector('.words .option')`))) break;
      await device.evaluate(`(() => {
        for (const item of document.querySelectorAll('.words [aria-pressed="true"]')) item.click();
        const items = document.querySelectorAll('.words .option');
        for (const index of [0, 1, 2, 3 + ${attempt}]) items[index % items.length]?.click();
      })()`);
      await sleep(80);
      await device.evaluate(
        `document.querySelector('app-groups-pad button[shybutton]:not(:disabled)')?.click()`,
      );
      await sleep(150);
    }
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await stage('groups-reveal');
    await endGame();

    // Rainhas: dois toques põem a rainha, e a última resolve
    for (const bot of bots) bot.waits = true;
    await play('queens');
    await stage('queens-playing');
    const right = solutionOf(bots[0].room.game);
    const tapCell = (cell) =>
      device.evaluate(`document.querySelectorAll('mv-queens-board button')[${cell}].click()`);
    for (const cell of [0, 1]) for (const _ of [1, 2]) await tapCell(cell);
    await device.waitFor(`document.querySelectorAll('mv-queens-board .wrong').length === 2`);
    await stage('queens-playing');
    // Apagar tudo por engano tem volta.
    await tap(t.clearAll);
    await device.waitFor(`!document.querySelector('mv-queens-board .wrong')`);
    await tap(t.undo);
    await device.waitFor(`document.querySelectorAll('mv-queens-board .wrong').length === 2`);
    await tap(t.clearAll);
    for (const cell of right) for (const _ of [1, 2]) await tapCell(cell);
    await device.waitFor(`!${button(t.clearAll)}`);
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await stage('queens-reveal');
    await endGame();

    // Palavra Proibida: a carta nunca chega ao painel nem a quem adivinha
    await play('taboo');
    await device.evaluate(
      `window.speaking = setInterval(() => ${button(t.tabooStart)}?.click(), 200)`,
    );
    await stage('taboo-playing');
    await device.evaluate('clearInterval(window.speaking)');
    const cards = bots.map((bot) => bot.room.game.card);
    const card = cards.find(Boolean);
    assert(card && cards.some((item) => !item), 'only the rivals and the speaker see the card');
    assert(
      !(await panel.evaluate(WITHOUT_LOG)).includes(`>${card.word}<`),
      'the card leaked to the panel',
    );
    await endGame();

    // Quem Sou Eu?: o painel nunca mostra o nome, porque quem adivinha olha para ela
    for (const id of ['mimic', 'whoami']) {
      await play(id);
      await device.evaluate(
        `window.speaking = setInterval(() => ${button(t.tabooStart)}?.click(), 200)`,
      );
      await stage(`${id}-playing`);
      await device.evaluate('clearInterval(window.speaking)');
      const { word } = bots.map((bot) => bot.room.game.card).find(Boolean);
      const speaker = bots.find((bot) => bot.room.you === bot.room.game.speakerId);
      if (speaker && id === 'whoami') assert(!speaker.room.game.card, 'the guesser saw the name');
      assert(
        !(await panel.evaluate(WITHOUT_LOG)).includes(`>${word}<`),
        `the card of ${id} leaked to the panel`,
      );
      await endGame();
    }

    // Sol e Lua: toques até a resposta, com as três seguidas marcadas em vermelho
    for (const bot of bots) bot.waits = true;
    const finishPuzzle = async (id) => {
      await device.waitFor(`!${button(t.clearAll)}`);
      // Quem termina antes assiste aos outros no próprio aparelho.
      await device.waitFor(
        `!!document.querySelector('.spectate iframe')?.contentDocument?.querySelector('mv-puzzle-mini')`,
      );
      if (id === 'suns') await stage('suns-playing', undefined, 'suns-spectating');
      for (const bot of bots) {
        bot.waits = false;
        bot.play(bot.room.game);
      }
      await stage(`${id}-reveal`);
      await endGame();
      for (const bot of bots) bot.waits = true;
    };
    await play('suns');
    await stage('suns-playing');
    const sky = solutionOf(bots[0].room.game);
    const cells = `[...document.querySelectorAll('mv-suns-board button')]`;
    await device.evaluate(`for (const cell of ${cells}) cell.click()`);
    await device.waitFor(`!!document.querySelector('mv-suns-board .wrong')`);
    await stage('suns-playing');
    await tap(t.clearAll);
    await device.evaluate(
      `${JSON.stringify(sky)}.forEach((value, index) => {
        for (let tap = 0; tap < value; tap++) ${cells}[index].click();
      })`,
    );
    await finishPuzzle('suns');

    // Um Traço Só: um arraste só, de verdade, pela tela
    await play('path');
    await stage('path-playing');
    const { size } = bots[0].room.game;
    const route = solutionOf(bots[0].room.game);
    const box = await device.evaluate(`(() => {
      const board = document.querySelector('mv-puzzle-board');
      board.scrollIntoView({ block: 'center' });
      const { left, top, width } = board.getBoundingClientRect();
      return { left, top, width };
    })()`);
    const pointOf = (cell) => ({
      x: box.left + (((cell % size) + 0.5) * box.width) / size,
      y: box.top + ((Math.floor(cell / size) + 0.5) * box.width) / size,
    });
    for (const [index, cell] of route.entries())
      await device.send('Input.dispatchTouchEvent', {
        type: index ? 'touchMove' : 'touchStart',
        touchPoints: [pointOf(cell)],
      });
    await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await finishPuzzle('path');

    // Sudoku: a casa e depois o número, com o repetido em vermelho
    const pressCell = (board, cell) =>
      device.evaluate(`document.querySelectorAll('mv-${board}-board button')[${cell}].click()`);
    await play('sudoku');
    await stage('sudoku-playing');
    const { given } = bots[0].room.game;
    const digits = `document.querySelectorAll('.digits button')`;
    const blank = given.indexOf(0);
    const row = Math.floor(blank / 6) * 6;
    const repeated = given.slice(row, row + 6).find(Boolean) ?? given[(blank + 6) % 36];
    const write = async (cell, digit) => {
      await pressCell('sudoku', cell);
      await device.waitFor(`!${digits}[0].disabled`);
      await device.evaluate(`${digits}[${digit - 1}].click()`);
    };
    if (repeated) {
      await write(blank, repeated);
      await device.waitFor(`!!document.querySelector('mv-sudoku-board .wrong')`);
    }
    await stage('sudoku-playing', undefined, 'sudoku-wrong');
    for (const [cell, digit] of solutionOf(bots[0].room.game).entries())
      if (!given[cell]) await write(cell, digit);
    await finishPuzzle('sudoku');

    // Deslize: um toque de verdade; o resto da solução vai direto pela conexão
    await play('slide');
    await stage('slide-playing');
    const tiles = bots[0].room.game.given;
    const beside = [0, 1, 2].map((x) => Math.floor(tiles.indexOf(0) / 3) * 3 + x).find((cell) => tiles[cell]); // prettier-ignore
    await pressCell('slide', beside);
    await device.waitFor(
      `document.querySelectorAll('mv-slide-board button')[${beside}].className.includes('hole')`,
    );
    await sleep(300);
    const sendCells = (values) =>
      device.evaluate(
        `window.lastSocket.send(JSON.stringify({ type: 'game.action', action: { type: 'cells', round: 1, values: ${JSON.stringify(values)} } }))`,
      );
    await sendCells(solutionOf(bots[0].room.game));
    await finishPuzzle('slide');

    // Encanamento: os toques de verdade até a água chegar a todos
    await play('pipes');
    await stage('pipes-playing');
    for (const [cell, turns] of solutionOf(bots[0].room.game).entries())
      for (let turn = 0; turn < turns; turn++) await pressCell('pipes', cell);
    await finishPuzzle('pipes');

    // Frascos: pega um, despeja no vazio e desfaz; o resto da solução vai direto pela conexão
    await play('flasks');
    await stage('flasks-playing');
    const pickFlask = (flask) =>
      device.evaluate(`document.querySelectorAll('mv-flasks-board button')[${flask}].click()`);
    const undo = `[...document.querySelectorAll('button')].find((item) => item.innerText.trim() === ${JSON.stringify(t.undo)})`;
    await pickFlask(0);
    await device.waitFor(`!!document.querySelector('mv-flasks-board .selected')`);
    await stage('flasks-playing', undefined, 'flasks-picked');
    await pickFlask(4);
    await device.waitFor(`!${undo}.disabled`);
    await stage('flasks-playing', undefined, 'flasks-poured');
    await device.evaluate(`${undo}.click()`);
    await device.waitFor(`${undo}.disabled`);
    await sleep(300);
    await sendCells(solutionOf(bots[0].room.game));
    await finishPuzzle('flasks');

    // Senha: uma tentativa montada na tela e a lista cheia
    await play('code');
    await stage('code-playing');
    await device.evaluate(`document.querySelectorAll('.palette button')[0].click()`);
    await device.evaluate(`document.querySelectorAll('.slots button')[0].click()`);
    for (const symbol of [0, 1, 2, 3])
      await device.evaluate(`document.querySelectorAll('.palette button')[${symbol}].click()`);
    await tap(t.codeTry);
    // A senha é sorteada: de vez em quando um destes palpites acerta, e a rodada acaba antes da lista cheia.
    const isSolved = `!document.querySelector('.palette')`;
    await device.waitFor(`document.querySelectorAll('.tries li').length === 1 || ${isSolved}`);
    for (let index = 0; index < 6; index++) await sendCells([index, index, 5, 4]);
    await device.waitFor(`document.querySelectorAll('.tries li').length === 7 || ${isSolved}`);
    if (!(await device.evaluate(isSolved))) {
      await tap(t.codeRepeat);
      await device.waitFor(`!document.querySelector('.slots .empty')`);
      await stage('code-playing', undefined, 'code-tries');
      await sendCells([5, 4, 5, 4]);
      await device.waitFor(isSolved);
    }
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await stage('code-reveal');
    await endGame();
    for (const bot of bots) bot.waits = false;

    // Super Jogo da Velha: a moldura mostra de quem é a vez, no painel e no aparelho
    for (const bot of bots) bot.waits = true;
    await play('ultimate');
    await stage('ultimate-playing');
    assert(
      await panel.evaluate(`!!document.querySelector('app-pairs-stage .table')`),
      'each board must show whose turn it is',
    );
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('mv-ultimate-board button')?.click(), 300)`,
    );
    await device.waitFor(`document.querySelectorAll('mv-ultimate-board .owner').length >= 2`);
    await stage('ultimate-playing', undefined, 'ultimate-middle');
    await stage('ultimate-reveal', 90_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    const scribble = async () => {
      const paper = await device.evaluate(`(() => {
        const paper = document.querySelector('.paper');
        paper.scrollIntoView({ block: 'center' });
        const { left, top } = paper.getBoundingClientRect();
        return { left, top };
      })()`);
      for (const step of [1, 2, 3, 4])
        await device.send('Input.dispatchTouchEvent', {
          type: step > 1 ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: paper.left + 30 * step, y: paper.top + 20 * step }],
        });
      await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    // Telefone Desenhado: escrever, desenhar, descrever e escolher no álbum
    await play('telephone');
    await stage('telephone-working');
    await type('line', 'um gato astronauta com medo de altura');
    await tap(t.send);
    await device.waitFor(`!!document.querySelector('app-sketch-pad')`);
    await stage('telephone-working');
    await scribble();
    await tap(t.ready);
    await device.waitFor(`!!document.querySelector('mv-drawing.paper + form')`);
    await stage('telephone-working');
    assert(
      !(await panel.evaluate(`!!document.querySelector('mv-drawing')`)),
      'the drawings stay secret until the end',
    );
    // As etapas que faltam se repetem: só o álbum interessa.
    const { steps } = bots[0].room.game;
    // O número da etapa é lido a cada vez: com o de antes, o servidor recusa o desenho, e o álbum perde uma página.
    while (bots[0].room.game.phase === 'working') {
      const { step } = bots[0].room.game;
      const stroke = { color: 1, wide: true, points: [200, 200, 800, 500] };
      const draw = [{ type: 'stroke', round: step, isNew: true, stroke }, { type: 'seen' }].map(
        (action) => JSON.stringify({ type: 'game.action', action }),
      );
      await device.evaluate(`(() => {
        const field = document.querySelector('input[name="line"]');
        if (field) {
          field.value = 'outra coisa';
          field.dispatchEvent(new Event('input', { bubbles: true }));
          setTimeout(() => document.querySelector('form button')?.click(), 50);
        } else if (document.querySelector('app-sketch-pad'))
          for (const message of ${JSON.stringify(draw)}) window.lastSocket.send(message);
      })()`);
      await sleep(600);
    }
    // Ninguém vota antes de o álbum inteiro ser conferido.
    for (const bot of bots) bot.waits = true;
    await stage('telephone-album');
    await panel.waitFor(`document.querySelectorAll('.pages li').length === ${steps}`, 40_000);
    await stage('telephone-album');
    await press('.page:not(:disabled)');
    await device.waitFor(`!!document.querySelector('.page[aria-pressed="true"]')`);
    for (const bot of bots) {
      bot.waits = false;
      bot.play(bot.room.game);
    }
    await stage('telephone-reveal');
    await endGame();

    // Camiseta Campeã: desenhar, escrever, montar com o que é dos outros e votar até sobrar uma
    await play('shirts');
    const noSecrets = async () =>
      assert(!(await panel.evaluate(`!!document.querySelector('mv-drawing')`)), 'a drawing leaked');
    for (let drawing = 1; drawing <= 2; drawing++) {
      await device.waitFor(`!!document.querySelector('app-sketch-pad')`);
      await stage('shirts-drawing');
      await scribble();
      await noSecrets();
      await tap(t.ready);
      if (drawing === 1)
        await device.waitFor(
          `window.lastRoom?.game?.step === 2 || document.body.innerText.includes('2/2')`,
        );
    }
    await device.waitFor(`!!document.querySelector('input[name="line"]')`);
    for (const bot of bots) bot.waits = true;
    await stage('shirts-writing');
    for (const line of ['só mais cinco minutos', 'eu avisei', 'campeão de nada']) {
      await type('line', line);
      await tap(t.send);
      await device.waitFor(`!document.querySelector('input[name="line"]')?.value`);
    }
    await stage('shirts-pairing');
    await noSecrets();
    await device.evaluate(`document.querySelectorAll('.choice')[1].click()`);
    await device.evaluate(`document.querySelectorAll('.option')[2].click()`);
    await device.waitFor(`!!document.querySelector('.choice:nth-child(2)[aria-pressed="true"]')`);
    await stage('shirts-pairing', undefined, 'shirts-pairing-chosen');
    await tap(t.send);
    const releaseBots = () => {
      for (const bot of bots) {
        bot.waits = false;
        bot.play(bot.room.game);
      }
    };
    releaseBots();
    for (const bot of bots) bot.waits = true;
    await stage('shirts-duel');
    await device.evaluate(`document.querySelector('.side:not(:disabled)')?.click()`);
    releaseBots();
    await stage('shirts-verdict');
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.side:not(:disabled):not([aria-pressed="true"])')?.click(), 700)`,
    );
    await stage('shirts-reveal', 120_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();
  }
  if (isPart(3)) {
    // Desarme a Bomba: o painel não recebe o manual, e o grupo junta os pedaços para acertar
    await play('defuse');
    await stage('defuse-playing');
    assert(
      !(await panel.evaluate(`!!document.querySelector('.manual')`)),
      'the manual leaked to the panel',
    );
    assert(
      (await device.evaluate(`document.querySelectorAll('.manual .line').length`)) >= 1,
      'the device must have its piece of the manual',
    );
    const defuse = () => bots[0].room.game;
    while (defuse().phase === 'playing') {
      const { operatorId, step } = defuse();
      // Tenta em ordem: o que falta para acertar pode estar só no aparelho, que o teste não lê.
      const operator = bots.find((bot) => bot.room.you === operatorId);
      for (let option = 0; option < 6 && defuse().step === step; option++) {
        if (defuse().phase !== 'playing') break;
        if (operator)
          operator.send({ type: 'game.action', action: { type: 'choose', round: step, option } });
        else
          await device.evaluate(
            `document.querySelectorAll('mv-color-pads .pad, .numbers .option')[${option}]?.click()`,
          );
        await sleep(120);
      }
    }
    await stage('defuse-reveal');
    await endGame();

    // Sintonia: o ponto secreto só vai para quem dá a dica
    await play('tune');
    await panel.waitFor(`!!document.querySelector('app-tune-stage')`);
    if (bots[0].room.game.guideId === 'p1') {
      await stage('tune-clue');
      assert(!(await panel.evaluate(`!!document.querySelector('.target')`)), 'the target leaked');
      await type('clue', 'sorvete');
      await tap(t.send);
    }
    await stage('tune-guessing');
    if (bots[0].room.game.guideId !== 'p1') {
      await device.evaluate(`(() => {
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
    await panel.waitFor(`${music} === 'game'`, 15_000);
    await type('guess', '42,5');
    await tap(t.send);
    await panel.waitFor(`['answer', 'right'].includes(document.documentElement.dataset.sound)`);
    await stage('guess-reveal');
    // Todos tocando em "Continuar", a rodada seguinte começa antes da hora.
    await tap(t.keepGoing);
    await panel.waitFor(
      `document.querySelector('.stage-footer').innerText.includes(${JSON.stringify(t.keepGoingCount(1, bots.length + 1))})`,
    );
    for (const bot of bots) bot.send({ type: 'ready', ready: true });
    await panel.waitFor(`!!document.querySelector('[data-stage="guess-answering"]')`, 3_000);
    await endGame();

    // Jogos de escolher uma opção
    for (const id of ['quiz', 'math', 'colors', 'likely', 'truth', 'odd', 'rather']) {
      await play(id);
      await stage(`${id}-answering`);
      await device.waitFor(`!!document.querySelector('.option:not(:disabled)')`);
      if (id === 'truth')
        await device.evaluate(`document.querySelectorAll('.bets .option')[2].click()`);
      await press('.stack .option');
      if (id === 'likely') {
        // A frase é sorteada: a tela tem de caber com a mais comprida.
        await panel.waitFor(`!!document.querySelector('[data-stage="likely-reveal"]')`);
        const [prompt] = LIKELY_PROMPTS.map((item) => item[language]).sort(
          (a, b) => b.length - a.length,
        );
        const { room } = bots[0];
        const state = {
          type: 'state',
          room: { ...room, you: null, game: { ...room.game, prompt } },
        };
        await panel.evaluate(
          `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify(state))} }))`,
        );
        await panel.waitFor(`document.body.innerText.includes(${JSON.stringify(prompt)})`);
      }
      await stage(`${id}-reveal`);
      await endGame();
    }

    // Perguntas da casa: o dono escreve, o painel guarda e nunca mostra as respostas antes da hora
    await device.evaluate(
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
      await device.waitFor(
        `document.body.innerText.includes(${JSON.stringify(t.houseTitle(index))})`,
      );
    }
    assert(
      JSON.parse(await panel.evaluate(`localStorage.getItem('muvuki.house')`)).length === 3,
      'the panel must keep the house questions',
    );
    assert(bots[0].room.house === null, 'the answers leaked to a player');
    await device.evaluate(`document.querySelector('app-house-panel').scrollIntoView()`);
    await stage('lobby', undefined, 'lobby-house');
    bots[0].waits = true;
    await play('house');
    await stage('house-answering');
    await device.waitFor(`document.body.innerText.includes(${JSON.stringify(t.housePresenter)})`);
    bots[0].waits = false;
    bots[0].play(bots[0].room.game);
    await stage('house-reveal');
    await endGame();

    // Vinte e Um: com 21 de saída não há botão e a rodada vira sozinha, por isso o clique se repete
    await play('blackjack');
    await stage('blackjack-playing');
    // Um toque duplo compra uma carta só. Quem recebe 21 de saída não tem o que comprar.
    const handSize = `(({ game, you }) => game.hands.find(({ playerId }) => playerId === you).cards.length)(JSON.parse(window.lastState).room)`;
    if (await device.evaluate(`!!${button(t.hit)}`)) {
      await device.evaluate(
        `${button(t.hit)}.click(); setTimeout(() => ${button(t.hit)}?.click(), 150)`,
      );
      await sleep(600);
      assert((await device.evaluate(handSize)) === 3, 'a double tap must draw only one card');
    }
    await device.evaluate(`window.autoplay = setInterval(() => ${button(t.stand)}?.click(), 150)`);
    await stage('blackjack-reveal');
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Sequência
    await play('sequence');
    await stage('sequence-show');
    await panel.waitFor(`document.querySelectorAll('mv-color-pads .pad:not(.dim)').length === 1`);
    await stage('sequence-input');
    for (const value of bots[0].sequence)
      await device.evaluate(`document.querySelectorAll('mv-color-pads .pad')[${value}].click()`);
    await stage('sequence-reveal');
    assert(
      (await device.evaluate('document.body.innerText')).includes(t.youStay),
      'the right sequence must keep the device in the game',
    );
    await endGame();

    // Palavra Secreta: as letras dos outros não aparecem no painel
    bots[0].waits = true;
    await play('word');
    await stage('word-answering');
    // A jogada de outra pessoa não apaga o que se digita, e o campo não passa do tamanho da palavra.
    await type('word', 'zebrados');
    bots[0].waits = false;
    bots[0].play(bots[0].room.game);
    await sleep(500);
    assert(
      (await device.evaluate(`document.querySelector('input[name="word"]').value`)) === 'zebra',
      'typing must survive the moves of the others and stop at five letters',
    );
    // Palavra que não existe: avisa, não gasta a tentativa e deixa o texto para corrigir.
    await type('word', 'xzxzx');
    await tap(t.tryWord);
    await device.waitFor(
      `document.body.innerText.includes(${JSON.stringify(t.errors.unknown_word)})`,
    );
    assert(
      await device.evaluate(
        `!document.querySelector('.tile') && document.querySelector('input[name="word"]').value === 'xzxzx'`,
      ),
      'an unknown word must not spend a try',
    );
    await stage('word-answering', undefined, 'word-unknown');
    // As teclas da tela escrevem no mesmo campo.
    for (const _ of 'xzxzx') await press('.key[aria-label]');
    await press('.key');
    await device.waitFor(`document.querySelector('input[name="word"]').value === 'Q'`);
    for (let index = 1; index <= 6; index++) {
      await type('word', words[(index - 1) % 2]);
      await tap(t.tryWord);
      await device.waitFor(
        `document.querySelectorAll('.tile').length === ${index * 5} || !document.querySelector('input')`,
      );
      // Se o palpite for a própria palavra secreta, a rodada acaba, e o painel mostra a resposta.
      if (index === 1) {
        const isShown = (await panel.evaluate('document.body.innerText')).includes(words[0]);
        assert(!isShown || bots[0].room.game.phase === 'reveal', 'a try leaked to the panel');
      }
      if (!(await device.evaluate(`!!document.querySelector('input')`))) break;
    }
    await stage('word-reveal');
    await endGame();

    // Última Carta, até alguém ganhar
    await play('lastcard');
    await stage('lastcard-playing');
    await device.evaluate(`window.autoplay = setInterval(() => {
    const next =
      document.querySelector('.colors .option') ??
      document.querySelector('.hand-card:not(:disabled)') ??
      ${button(t.drawCard)} ??
      ${button(t.passTurn)};
    if (next) next.click();
  }, 150)`);
    await stage('lastcard-reveal', 90_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Blefe: o painel só mostra as mentiras na votação
    await play('bluff');
    await stage('bluff-writing');
    await type('lie', 'minha mentira');
    await tap(t.send);
    await stage('bluff-voting');
    assert(
      (await panel.evaluate('document.body.innerText')).includes('MINHA MENTIRA'),
      'the lie must be among the options',
    );
    await device.waitFor(`document.querySelectorAll('.option:disabled').length === 1`);
    await press('.option:not(:disabled)');
    await stage('bluff-reveal');
    await endGame();

    // Mil Histórias: as cartas só chegam à mesa na votação, e sem dono. Os robôs esperam cada tela ser conferida.
    const release = () => {
      for (const bot of bots) {
        bot.waits = false;
        bot.play(bot.room.game);
      }
    };
    const hold = () => {
      for (const bot of bots) bot.waits = true;
    };
    hold();
    await play('tales');
    await stage('tales-clue');
    const tellsTale = bots[0].room.game.tellerId === 'p1';
    const pickCard = (index) =>
      device.evaluate(`document.querySelectorAll('.card')[${index}].click()`);
    if (!tellsTale) {
      // O servidor não conhece este papel: serve só para conferir a tela de quem conta.
      const teller = bots.find((bot) => bot.room.you === bot.room.game.tellerId);
      const { room } = teller;
      const state = { type: 'state', room: { ...room, you: 'p1' } };
      state.room.game = { ...room.game, tellerId: 'p1' };
      const data = JSON.stringify(JSON.stringify(state));
      await device.evaluate(
        `window.lastSocket.onmessage(new MessageEvent('message', { data: ${data} }))`,
      );
      await device.waitFor(`!!document.querySelector('input[name="clue"]')`);
      await stage('tales-clue', undefined, 'tales-teller');
      teller.waits = false;
      teller.play(teller.room.game);
    } else {
      await pickCard(1);
      await press('.ideas button');
      await stage('tales-clue', undefined, 'tales-teller');
      await tap(t.send);
    }
    await stage('tales-picking');
    assert(
      !(await panel.evaluate(`!!document.querySelector('mv-tale-card')`)),
      'the cards leaked to the panel',
    );
    if (!tellsTale) {
      await pickCard(1);
      await tap(t.send);
    }
    release();
    hold();
    await stage('tales-voting');
    if (!tellsTale) {
      await device.waitFor(`document.querySelectorAll('.card:disabled').length === 1`);
      await press('.card:not(:disabled)');
    }
    release();
    await stage('tales-reveal');
    await endGame();

    // Rabisco: o painel mostra o desenho e nunca a palavra. O aparelho é conferido nos dois papéis:
    // o que o sorteio não der é posto no estado.
    hold();
    await play('draw');
    await stage('draw-choosing');
    const isArtist = bots[0].room.game.artistId === 'p1';
    const longWords = ['guarda-chuva', 'máquina de lavar', 'montanha-russa'];
    if (isArtist) {
      await tap(t.drawSkip(2));
      await tap(t.drawSkip(1));
      await press('.choice');
    } else {
      // O sorteio não deu este papel: serve para conferir a tela de quem escolhe.
      const game = { ...bots[0].room.game, artistId: 'p1', choices: longWords };
      await show(device, { ...bots[0].room, you: 'p1', game });
      await device.waitFor(`document.querySelectorAll('.choice').length === 3`);
      await stage('draw-choosing');
    }
    release();
    await stage('draw-drawing');
    const { game: drawGame } = bots[0].room;
    const drawnWord = isArtist
      ? await device.evaluate(`document.querySelector('.word').textContent`)
      : bots.find((bot) => bot.room.you === drawGame.artistId).room.game.word;
    assert(drawnWord, 'the artist did not receive the word');
    const drawLine = async () => {
      const [x, y] = await device.evaluate(`(() => {
      document.querySelector('.paper').scrollIntoView({ block: 'center' });
      const box = document.querySelector('.paper').getBoundingClientRect();
      return [box.left, box.top];
    })()`);
      const touch = (type, step) =>
        device.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: step ? [{ x: x + 30 * step, y: y + 20 * step }] : [],
        });
      const before = await device.evaluate(`document.querySelectorAll('.paper polyline').length`);
      await touch('touchStart', 1);
      for (let step = 2; step <= 6; step++) await touch('touchMove', step);
      await touch('touchEnd');
      await device.waitFor(`document.querySelectorAll('.paper polyline').length === ${before + 1}`);
      const points = await device.evaluate(
        `[...document.querySelectorAll('.paper polyline')].pop().getAttribute('points').split(' ').length`,
      );
      assert(points >= 8, `the finger line lost points: ${points}`);
    };
    const guessOnDevice = async () => {
      await type('word', 'um palpite errado');
      await tap(t.send);
    };
    if (isArtist) await drawLine();
    else {
      await guessOnDevice();
      await panel.waitFor(`document.body.innerText.includes('um palpite errado')`);
    }
    await panel.waitFor(`document.querySelectorAll('.paper polyline').length === 1`);
    assert(
      !(await panel.evaluate('document.documentElement.outerHTML')).includes(`>${drawnWord}<`),
      'the word leaked to the panel',
    );
    await stage('draw-drawing');
    const drawers = drawGame.players;
    const guessed = {
      ...drawGame,
      misses: drawers.map((playerId, index) => ({
        playerId,
        text: index % 3 ? 'um palpite bem comprido' : null,
        isClose: index % 3 === 0,
      })),
      past: drawers.slice(0, 5).map((playerId, index) => ({
        playerId,
        word: longWords[index % 3],
        solved: index,
        guessers: drawers.length - 1,
      })),
    };
    await showBoth({ ...guessed, solved: drawers.slice(1, 4), word: null }, {});
    await stage('draw-drawing', undefined, 'draw-history');
    for (const count of [2, 4, drawers.length - 2]) {
      await showBoth({ ...guessed, solved: drawers.slice(1, 1 + count), word: null }, {});
      await stage('draw-drawing', undefined, `draw-history-${count}`);
    }
    const entries = drawers.map((playerId) => ({ playerId, points: 150, timeMs: 9_000 }));
    await showBoth({ ...guessed, phase: 'reveal', word: 'máquina de lavar', entries }, {});
    await stage('draw-reveal', undefined, 'draw-reveal-history');
    // O painel volta ao desenho sem depender de uma atualização do servidor.
    await showBoth({ ...guessed, word: null }, {});
    await device.evaluate(
      `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(
        JSON.stringify({
          type: 'state',
          room: {
            ...bots[0].room,
            you: 'p1',
            game: isArtist
              ? { ...guessed, artistId: 'p2', word: null, strokes: [] }
              : { ...guessed, artistId: 'p1', word: 'guarda-chuva', strokes: [] },
          },
        }),
      )} }))`,
    );
    // O servidor não conhece este papel: o que o aparelho mandar agora não sai daqui.
    await device.evaluate('window.lastSocket.send = () => {}');
    await device.waitFor(`!!document.querySelector('${isArtist ? 'input' : '.paper'}')`);
    if (!isArtist) await drawLine();
    await stage('draw-drawing');
    await device.evaluate('delete window.lastSocket.send');
    // Todos acertam menos o aparelho, e a rodada termina pelo tempo ou pelo palpite dele.
    for (const bot of bots)
      if (bot.room.you !== drawGame.artistId)
        bot.send({ type: 'game.action', action: { type: 'word', word: drawnWord } });
    if (!isArtist) {
      await panel.waitFor(
        `document.querySelectorAll('.side .list mv-player').length === ${PLAYERS - 2}`,
      );
      await type('word', drawnWord);
      await tap(t.send);
    }
    await stage('draw-reveal');
    assert(
      (await panel.evaluate(`document.querySelector('.word').textContent`)) === drawnWord,
      'the panel must show the word at the end',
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
    await device.waitFor(
      `document.body.innerText.includes(${JSON.stringify(t.errors.answers_repeat)})`,
    );
    await type('wrong1', 'Feijoada');
    await tap(t.send);
    await stage('friends-answering');
    const authorId = bots[0].room.game.authorId;
    assert(authorId, 'the question must have an author');
    if (authorId === 'p1')
      assert(
        await device.evaluate(`!document.querySelector('.stack .option:not(:disabled)')`),
        'the author must not answer',
      );
    else await press('.stack .option');
    await stage('friends-reveal');
    await endGame();

    // Memória: o aparelho vira duas cartas na vez dele
    await play('memory');
    await stage('memory-playing');
    await device.waitFor(
      `!!document.querySelector('mv-memory-board button:not(:disabled)')`,
      60_000,
    );
    await device.evaluate(`window.autoplay = setInterval(() => {
    const cards = document.querySelectorAll('mv-memory-board button:not(:disabled)');
    cards[Math.floor(Math.random() * cards.length)]?.click();
  }, 150)`);
    await panel.waitFor(`document.querySelectorAll('mv-memory-board .up').length >= 2`);
    await stage('memory-showing', 30_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Dedo Nervoso: conta cada toque
    await play('taps');
    await stage('taps-waiting');
    await device.waitFor(`!!document.querySelector('.pad.go')`);
    for (let index = 1; index <= 12; index++) {
      await device.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: 100 + index * 10, y: 400 }],
      });
      await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await device.waitFor(`document.querySelector('.pad strong').innerText === '12'`);
    await stage('taps-go');
    await stage('taps-reveal', 20_000);
    await device.waitFor(`document.body.innerText.includes(${JSON.stringify(t.taps(12))})`);
    await endGame();

    // Bomba-Relógio: explode sozinha
    await play('bomb');
    await stage('bomb-playing');
    await device.evaluate(
      `window.autoplay = setInterval(() => document.querySelector('.option')?.click(), 400)`,
    );
    await stage('bomb-reveal', 45_000);
    await device.evaluate('clearInterval(window.autoplay)');
    await endGame();

    // Impostor: o segredo não pode aparecer no painel antes do fim
    await play('impostor');
    await stage('impostor-secret');
    const word = secretWord();
    assert(word, 'no player received the secret word');
    const assertHidden = async () => {
      const html = await panel.evaluate('document.documentElement.outerHTML');
      assert(!html.includes(word), 'the secret word leaked to the panel');
    };
    await assertHidden();
    await tap(t.revealSecret);
    const impostor = impostorId() === 'p1';
    await device.waitFor(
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
    const target = await device.evaluate(`document.querySelectorAll('.option').length`);
    assert(target === PLAYERS - 1, `expected ${PLAYERS - 1} accusation options, got ${target}`);
    const suspect = bots.find((bot) => bot.room.you === impostorId()) ?? bots[0];
    await tap(BOTS[suspect.index]);
    if (impostor) {
      await stage('impostor-lastChance');
      await assertHidden();
      await press('.stack button');
    }
    await stage('impostor-reveal');
    assert(
      (await panel.evaluate('document.body.innerText')).includes(word),
      'the panel must show the word at the end',
    );
    for (const page of [panel, device])
      await page.waitFor(`document.querySelectorAll('mv-global-ranking .entry').length >= 3`);
    await stage('results');
    // Um torneio inteiro demora demais: o placar dele é este mesmo, com um torneio posto no estado.
    const games = ['quiz', 'rather', 'bluff', 'word', 'bomb', 'math', 'impostor'];
    for (const [index, name, hasTeams] of [
      // Sem torneio, com a conta dos pontos de cada um.
      [-1, 'results', false],
      [-1, 'results', true],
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
        results: {
          ...room.results,
          highlights,
          points: room.players.map(({ id }) => ({
            playerId: id,
            parts: [
              { reason: 'majority', points: 1_200 },
              { reason: 'speed', points: 345 },
              { reason: 'fooled', points: 150 },
            ],
          })),
        },
        audienceResult: { right: 13, total: 20 },
        tournament: index < 0 ? null : { games, index, scores, rounds, highlights },
      };
      for (const [page, you] of [
        [panel, null],
        [device, 'p1'],
      ])
        await page.evaluate(
          `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room: { ...state, you } }))} }))`,
        );
      const title = JSON.stringify(
        index < 0 ? t.scoreboard : index === 6 ? t.tournamentOver : t.tournamentScores,
      );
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
        await device.evaluate('document.documentElement.scrollWidth <= innerWidth'),
        'the scores must fit the device width',
      );
    }
    // O próximo estado do servidor traz o placar de verdade.
    bots[0].send({ type: 'ready', ready: true });
    bots[0].send({ type: 'ready', ready: false });
    // Repete o mesmo jogo e volta ao salão
    // O placar pode guardar o voto do estado montado: vale o do servidor.
    await device.waitFor(`!${button(t.playAgain)}?.matches('[aria-pressed="true"]')`);
    await tap(t.playAgain);
    for (const bot of bots) bot.send({ type: 'ready', ready: true, again: true });
    await stage('impostor-secret');
    await endGame();
    // Prêmios da festa: um para cada jogador
    await tap(t.awards);
    await panel.waitFor(`document.querySelectorAll('.awards li').length === ${PLAYERS}`);
    await device.waitFor(`document.body.innerText.includes(${JSON.stringify(t.yourAward)})`);
    // Os cartões entram um de cada vez.
    await sleep(4_500);
    await stage('awards');
    // E os mais longos, para conferir se cabem.
    const kinds = AWARD_KINDS.map((kind) => [
      kind,
      Object.values(t.awardKinds[kind]).join('').length,
    ])
      .sort((a, b) => b[1] - a[1])
      .slice(0, PLAYERS);
    const { room: awardsRoom } = bots[0];
    const awards = awardsRoom.players.map(({ id }, index) => ({
      playerId: id,
      kind: kinds[index][0],
    }));
    await panel.evaluate(
      `window.lastSocket.onmessage(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify({ type: 'state', room: { ...awardsRoom, you: null, awards } }))} }))`,
    );
    await stage('awards');
    await tap(t.chooseGame);
    await stage('lobby');
    // O dono muda as regras do jogo em que votou
    await tap(t.games.impostor.name);
    await device.evaluate(
      `document.querySelectorAll('details').forEach((item) => (item.open = true))`,
    );
    await device.waitFor(
      `document.body.innerText.includes(${JSON.stringify(t.rulesOf(t.games.impostor.name))})`,
    );
    await device.evaluate(`document.querySelectorAll('.step')[1].click()`);
    await device.waitFor(`document.querySelector('.rule strong').innerText === '40 s'`);
    await stage('lobby');
    if (shots) {
      await device.send('Emulation.setDeviceMetricsOverride', { ...DEVICE, height: 2600 });
      await device.screenshot(join(shots, '99-settings-device.png'));
      await device.send('Emulation.setDeviceMetricsOverride', DEVICE);
    }
    await tap(t.defaults);

    // Aparelho recarregado volta para a mesma vaga
    await device.goto(`${ORIGIN}/play/${code}`);
    await device.waitFor(`!!document.querySelector('app-lobby')`);
    await panel.waitFor(
      `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
    );

    // Reflexo
    await play('reflex');
    await stage('reflex-waiting');
    await device.waitFor(`!!document.querySelector('.pad.go')`);
    await sleep(150);
    await device.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 180, y: 400 }],
    });
    await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await stage('reflex-reveal');
    const reaction = await device.evaluate(
      `[...document.querySelectorAll('.play')].find((item) => item.innerText.includes('Ana')).innerText`,
    );
    assert(/\d+ ms/.test(reaction), `unexpected reaction on the device: ${reaction}`);

    // O painel guarda as perguntas que já saíram.
    const saved = await panel.evaluate(`localStorage.getItem('muvuki.seen')`);
    assert(JSON.parse(saved ?? '{}').quiz, `the panel did not save the questions: ${saved}`);

    // Versão nova no meio da partida: as telas avisam, a partida segue e, depois dela, o servidor é trocado
    const shows = (text) => `document.body.innerText.includes(${JSON.stringify(text)})`;
    server.kill('SIGUSR2');
    for (const page of [panel, device]) await page.waitFor(shows(t.updates.later));
    await stage('reflex-reveal');
    // O controle do Reflexo ocupa o aparelho inteiro, sem o botão de encerrar.
    await device.evaluate(`window.lastSocket.send('{"type":"host.lobby"}')`);
    // No salão, a contagem corre com o botão, e quem publica espera por ela.
    const holding = async () =>
      (await (await fetch(`http://localhost:${PORT}/api/health`)).json()).playing;
    const updateButton = `document.querySelector('[data-testid="update-now"]')`;
    for (const page of [panel, device]) {
      await page.waitFor(`!!${updateButton}`);
      const left = await page.evaluate(`document.querySelector('.bar mv-elapsed').innerText`);
      assert(/^[01]:\d\d$/.test(left), `unexpected countdown to the update: ${left}`);
    }
    await stage('lobby');
    assert((await holding()) === 1, 'the server should wait for the countdown');
    // Pelo controle remoto: o foco aparece, e OK adianta a troca para todos.
    await panel.evaluate(`${updateButton}.focus()`);
    const outline = await panel.evaluate(`getComputedStyle(${updateButton}).outlineStyle`);
    assert(outline === 'solid', `the update button should show the focus: ${outline}`);
    if (shots) await panel.screenshot(join(shots, 'update-focus-panel.png'));
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' };
    await panel.send('Input.dispatchKeyEvent', { type: 'keyDown', ...enter });
    await panel.send('Input.dispatchKeyEvent', { type: 'keyUp', ...enter });
    for (const page of pages) {
      await page.waitFor(`${shows(t.updates.now)} && !${updateButton}`);
      if (shots)
        await page.screenshot(join(shots, `update-now-${page === panel ? 'panel' : 'device'}.png`));
      // Finge que a página é da versão anterior: ela precisa recarregar sozinha.
      await page.evaluate(`document.querySelector('meta[name="version"]').content = 'old'`);
      const release = await page.evaluate(`document.querySelector('mv-logo small').innerText`);
      assert(release === RELEASE, `unexpected release next to the name: ${release}`);
    }
    assert((await holding()) === 0, 'the server should be free to restart');
    const stopped = once(server, 'exit');
    server.kill('SIGTERM');
    await stopped;
    server = await startServer();
    for (const page of pages) {
      const isNew = `(document.querySelector('meta[name="version"]') || {}).content`;
      await page.waitFor(`![undefined, 'old'].includes(${isNew})`);
      await page.waitFor(`!!document.querySelector('app-lobby') && !${shows(t.updates.now)}`);
    }
    // A sala restaurada já mostra todos os jogadores: espera a conexão de cada um antes de jogar.
    for (const bot of bots) bot.resume();
    await Promise.all(bots.map((bot) => once(bot.socket, 'open')));
    await panel.waitFor(
      `document.querySelectorAll('app-lobby mv-player:not([mini])').length === ${PLAYERS}`,
    );
    // E a festa continua.
    await play('quiz');
    await stage('quiz-answering');
  }
  for (const page of pages) problems.push(...page.errors);
  assert(!problems.length, `${problems.length} problems`);
  console.log(
    `Party ok in ${language}${part ? ` (part ${part})` : ''} on Chromium 68 and device: ${seen.length} stages`,
  );
} finally {
  // Aparecem mesmo que a festa pare no meio.
  if (shrunk.size) console.log('shrunk to fit:', JSON.stringify(Object.fromEntries(shrunk)));
  if (problems.length) console.error(problems.join('\n'));
  for (const bot of bots) bot.socket.terminate();
  await Promise.all(pages.map((page) => page.close()));
  if (server?.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
  await rm(stateFolder, { recursive: true, force: true });
}
