// Salas sem painel: um Chromium atual cria a sala e joga cada jogo com 5 jogadores simulados.
// Falha com erro de JS, imagem quebrada, rolagem lateral ou jogo que não anda. Seis salas em paralelo.
// CHECK_LANGUAGE=pt|en|es escolhe o idioma. SCREENSHOTS=<pasta> grava uma tela por etapa. ONLY=<jogos> limita os jogos.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { GAMES, TAGS_OF } from '@muvuki/shared';
import { en } from '../projects/client/src/i18n/en.ts';
import { es } from '../projects/client/src/i18n/es.ts';
import { pt } from '../projects/client/src/i18n/pt.ts';
import { createBots } from './bots.mjs';
import { currentChromium, openBrowser, waitForOutput } from './browser.mjs';
import { killOnExit } from './cleanup.mjs';
import { auditReport, auditScreen } from './screen-audit.mjs';

const language = process.env.CHECK_LANGUAGE ?? 'pt';
const t = { pt, en, es }[language];
const PORT = 4490 + ['pt', 'en', 'es'].indexOf(language);
const ORIGIN = `http://localhost:${PORT}`;
/** `SCREEN=740x360` faz as capturas em outro tamanho. */
const [width, height] = (process.env.SCREEN ?? '360x740').split('x').map(Number);
const DEVICE = { width, height, deviceScaleFactor: 2, mobile: true };
/** A última é a das capturas. */
const SIZES = [
  [320, 568],
  [740, 360],
  [820, 1180],
  [1180, 820],
  [1366, 768],
  [1366, 650],
  [1920, 950],
  [2560, 1080],
  [3440, 1277],
  [DEVICE.width, DEVICE.height],
];
const ROOMS = 6;
const BOTS = 5;
/** Tempo de cada jogo. Os que não chegam ao fim nele param aqui. */
const GAME_MS = 12_000;
/** O álbum abre uma página por vez, e só interessa completo. */
const ALBUM_MS = 45_000;
const shots = process.env.SCREENSHOTS;
/** `THEME=light` confere o tema claro, e `AUDIT=<arquivo>` guarda o que a auditoria achou em cada tela. */
const { THEME: theme = 'dark', AUDIT: report } = process.env;
if (shots) await mkdir(shots, { recursive: true });
const only = process.env.ONLY?.split(',');
const games = GAMES.filter(({ id }) => id !== 'house' && (!only || only.includes(id))).map(
  ({ id }) => id,
);

const { binary, env } = currentChromium();

const problems = [];
const tall = [];
const seen = new Set();

/** O que se usa para jogar e só aparece rolando a página: quanto falta e qual é. */
function belowFold() {
  const hidden = [
    ...document.querySelectorAll(
      '[class*="sheet"] > :is([class*="pad"], *) :is(button, input, canvas)',
    ),
  ]
    .filter((item) => item.closest('main > *')?.localName.endsWith('-pad') && item.clientWidth)
    .map((item) => [Math.round(item.getBoundingClientRect().bottom - innerHeight), item])
    .filter(([below]) => below > 0);
  const [below, item] = hidden.sort((a, b) => b[0] - a[0])[0] ?? [0];
  return `play ${below} ${hidden.length} ${item ? item.innerText?.trim().replace(/\s+/g, '_').slice(0, 20) || item.localName : ''}`;
}

/** Botões com o texto para fora. Selos e sinais soltos (`absolute`) passam da borda de propósito. */
function cutButtons() {
  const isLoose = (item, button) =>
    item !== button &&
    (getComputedStyle(item).position === 'absolute' || isLoose(item.parentElement, button));
  return [...document.querySelectorAll('button')]
    .filter((button) => {
      const box = button.getBoundingClientRect();
      const texts = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      while (box.width && texts.nextNode()) {
        const { currentNode: text } = texts;
        if (!text.data.trim() || isLoose(text.parentElement, button)) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        const { left, right } = range.getBoundingClientRect();
        if (left < box.left - 1 || right > box.right + 1) return true;
      }
      return false;
    })
    .map((button) => button.innerText.trim());
}

/** Um painel entra com o código, e o aparelho volta a ser só o controle. */
async function showOnPanel(code, page) {
  const panel = await openBrowser({ name: 'panel', binary, env });
  try {
    await panel.send('Page.enable');
    await panel.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('muvuki.language', '${language}')`,
    });
    await panel.goto(`${ORIGIN}/panel/`);
    await panel.waitFor(`!!document.querySelector('app-show-room input')`);
    if (shots) await panel.screenshot(join(shots, 'panel-home.png'));
    await panel.evaluate(`(() => {
      document.querySelector('app-show-room input').value = '${code.toLowerCase()}';
      document.querySelector('app-show-room button').click();
    })()`);
    await panel.waitFor(`document.body.innerText.includes('${code}')`);
    await page.waitFor('window.lastRoom.hasScreen');
    await page.waitFor(
      `!document.querySelector('app-invite-panel, [data-testid="sound"]') && !document.documentElement.dataset.music`,
    );
    problems.push(...panel.errors);
  } finally {
    await panel.close();
  }
}

/** Quem chega no meio da partida assiste a ela pelo próprio aparelho. */
async function watchMatch(code, host, send) {
  await send({ type: 'vote', choice: 'memory' });
  await send({ type: 'host.start' });
  await host.waitFor(`window.lastRoom.phase === 'playing'`);
  const page = await openBrowser({ name: 'latecomer', binary, env });
  try {
    await page.send('Page.enable');
    await page.send('Emulation.setDeviceMetricsOverride', DEVICE);
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('muvuki.language', '${language}')`,
    });
    await page.goto(`${ORIGIN}/play/${code}`);
    await page.waitFor(`!!document.querySelector('input[name="name"]')`);
    await page.evaluate(`(() => {
      const input = document.querySelector('input[name="name"]');
      input.value = 'Zeca';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await page.waitFor(`!document.querySelector('form button[type="submit"]').disabled`);
    await page.evaluate(`document.querySelector('form button[type="submit"]').click()`);
    await page.waitFor(
      `!!document.querySelector('app-watch iframe')?.contentDocument?.querySelector('app-memory-stage')`,
    );
    if (shots) {
      await sleep(1_000);
      await page.screenshot(join(shots, 'watch.png'));
    }
    const extra = await page.evaluate('document.documentElement.scrollWidth - innerWidth');
    if (extra > 1) problems.push(`overflows on watch: ${extra}px`);
    if (await host.evaluate('window.lastRoom.hasScreen'))
      problems.push('a viewer must not count as a panel');
    problems.push(...page.errors);
  } finally {
    await page.close();
  }
  await send({ type: 'host.lobby' });
  await host.waitFor(`window.lastRoom.phase === 'lobby'`);
}

async function playRoom(index) {
  const page = await openBrowser({ name: `device ${index + 1}`, binary, env });
  let bots = [];
  try {
    const { Bot } = createBots({ port: PORT, language, problems, bots: () => bots });
    await page.setScreen(DEVICE);
    await page.send('Page.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      // Só a primeira sala toca música: gerar a das seis ao mesmo tempo atrasa a conferência no CI.
      source: `localStorage.setItem('muvuki.language', '${language}');
      localStorage.setItem('shy-theme', '${theme}');
      if (${index > 0}) localStorage.setItem('muvuki.sound', 'false');
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args);
          window.lastSocket = this;
          this.addEventListener('message', ({ data }) => {
            const message = JSON.parse(data);
            if (message.type === 'state') window.lastRoom = message.room;
          });
        }
      };`,
    });
    const send = (message) =>
      page.evaluate(`window.lastSocket.send(${JSON.stringify(JSON.stringify(message))})`);
    const check = async (name) => {
      if (seen.has(name)) return;
      seen.add(name);
      if (shots) await sleep(500);
      await page.waitFor('[...document.images].every((image) => image.complete)');
      const broken = await page.evaluate(
        '[...document.images].filter((image) => image.complete && !image.naturalWidth).map((image) => image.src)',
      );
      problems.push(...broken.map((src) => `image not loaded on ${name}: ${src}`));
      if (shots) await page.screenshot(join(shots, `${name}.png`));
      if (report) await auditScreen(page, theme, name);
      for (const [width, height] of SIZES) {
        await page.setScreen({ ...DEVICE, width, height });
        await page.waitFor(`screen.width === ${width}`);
        await sleep(60);
        const extra = await page.evaluate(`document.documentElement.scrollWidth - ${width}`);
        if (extra > 1) problems.push(`${width}x${height} overflows on ${name}: ${extra}px`);
        const cut = await page.evaluate(`(${cutButtons})()`);
        if (cut.length)
          problems.push(`${width}x${height} cuts a button on ${name}: ${cut.join(', ')}`);
        if (process.env.HEIGHTS)
          tall.push(
            [
              await page.evaluate('document.documentElement.scrollHeight - innerHeight'),
              `${width}x${height}`,
              name,
              await page.evaluate(`(${belowFold})()`),
            ].join(' '),
          );
      }
    };

    await page.goto(`${ORIGIN}/play/new`);
    await page.waitFor(`!!document.querySelector('[data-testid="create"]')`);
    await page.evaluate(`(() => {
      const input = document.querySelector('input[name="name"]');
      input.value = 'Ana';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await check('join');
    await page.waitFor(`!document.querySelector('[data-testid="create"]').disabled`);
    await page.evaluate(`document.querySelector('[data-testid="create"]').click()`);
    const code = await page.waitFor(
      `document.querySelector('app-invite-panel [data-testid="code"]')?.innerText.trim()`,
    );
    bots = Array.from({ length: BOTS }, (_, bot) => new Bot(code, bot));
    await page.waitFor(`window.lastRoom?.players.length === ${BOTS + 1}`);
    await check('lobby');
    const shown = await page.evaluate(`document.querySelectorAll('.catalog .game').length`);
    if (shown !== GAMES.length)
      problems.push(`lobby shows ${shown} games instead of ${GAMES.length}`);
    if (index === 0) {
      // O filtro continua depois de recarregar a página, e sai com um toque.
      const matches = GAMES.filter(
        ({ id, minPlayers }) => minPlayers === 1 && TAGS_OF[id].includes('coop'),
      ).length;
      const press = (text) =>
        page.evaluate(
          `[...document.querySelectorAll('.chips button')].find((item) => item.innerText.trim().startsWith(${JSON.stringify(text)})).click()`,
        );
      const games = (count) =>
        page.waitFor(`document.querySelectorAll('.catalog .game').length === ${count}`);
      const openFilters = () =>
        page.evaluate(`document.querySelector('[data-testid="filters"]').click()`);
      const clearFilters = () =>
        page.evaluate(`document.querySelector('[data-testid="clear-filters"]').click()`);
      await openFilters();
      await press(t.tags.coop);
      await press(t.solo);
      await games(matches);
      await check('lobby-filtered');
      await page.evaluate(`scrollTo(0, document.body.scrollHeight)`);
      await check('lobby-end');
      await page.evaluate('window.lastRoom = null');
      await page.send('Page.reload');
      await page.waitFor('!!window.lastRoom');
      await games(matches);
      await clearFilters();
      await games(GAMES.length);

      // Favoritos: a estrela fica no perfil e volta depois de recarregar a página.
      const stars = `document.querySelectorAll('.star[aria-pressed="true"]').length`;
      await page.evaluate(`document.querySelectorAll('.star')[3].click()`);
      await page.evaluate(`document.querySelectorAll('.star')[5].click()`);
      await page.waitFor(`${stars} === 2`);
      await press(t.favorites);
      await games(2);
      await check('lobby-favorites');
      await page.evaluate('window.lastRoom = null');
      await page.send('Page.reload');
      await page.waitFor('!!window.lastRoom');
      await games(2);
      await clearFilters();
      await games(GAMES.length);

      // No meio da lista, a busca continua à vista e volta para o primeiro resultado.
      await page.evaluate(`scrollTo(0, document.body.scrollHeight / 2)`);
      await page.waitFor('scrollY > 500');
      const isInView = `(() => {
        const bar = document.querySelector('app-top-bar').getBoundingClientRect();
        const tools = document.querySelector('.tools').getBoundingClientRect();
        return Math.abs(tools.top - bar.bottom) < 2;
      })()`;
      // Deitado falta altura, e ela rola junto com a página.
      if (height > width) await page.waitFor(isInView);
      await check('lobby-scrolled');
      await page.evaluate(`(() => {
        const input = document.querySelector('input[type="search"]');
        input.value = 'mau mau';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      await page.waitFor(
        `document.querySelector('.catalog .game strong')?.innerText === ${JSON.stringify(t.games.lastcard.name)}`,
      );
      await check('lobby-search');
      await page.evaluate(`document.querySelector('[data-testid="clear-search"]').click()`);
      await games(GAMES.length);
    }
    // O som sai do aparelho do dono depois de um toque de verdade, e ele pode desligar.
    const music = 'document.documentElement.dataset.music';
    const tapSound = async (isOn) => {
      const saved = `localStorage.getItem('muvuki.sound') === '${isOn}'`;
      // Com a máquina ocupada, o salão ainda se ajusta depois da troca de tamanho: espera o botão parar.
      const [x, y] = await page.waitFor(`(() => {
        const button = document.querySelector('[data-testid="sound"]');
        button.scrollIntoView({ block: 'center', behavior: 'instant' });
        const box = button.getBoundingClientRect();
        const point = [box.x + box.width / 2, box.y + box.height / 2];
        const isStill = innerWidth === ${DEVICE.width} && String(window.lastPoint) === String(point);
        window.lastPoint = point;
        return isStill && button.contains(document.elementFromPoint(...point)) && point;
      })()`);
      for (const type of ['mousePressed', 'mouseReleased'])
        await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      await page.waitFor(saved);
    };
    if (index === 0) {
      await tapSound(false);
      await page.waitFor(`!${music}`);
      await tapSound(true);
      await page.waitFor(`${music} === 'lobby'`);
      // Cada aparelho escolhe as próprias animações e o que quer ouvir.
      const press = (id) =>
        page.evaluate(`document.querySelector('[data-testid="${id}"]').click()`);
      const isLight = `'light' in document.documentElement.dataset`;
      await press('device');
      await page.waitFor(`!!document.querySelector('[data-testid="device-sounds"]')`);
      await press('device-music');
      await page.waitFor(`!${music}`);
      await press('effects-light');
      await page.waitFor(isLight);
      await check('lobby-device');
      await press('device-music');
      await page.waitFor(`${music} === 'lobby'`);
      await press('effects-auto');
      await press('close');
    }
    bots[0].send({ type: 'react', reaction: 'laugh' });
    await page.waitFor(`!!document.querySelector('mv-reactions img')`);
    // O guia já é conferido na festa com o painel.
    await send({ type: 'host.option', key: 'guide', value: false });

    // O chefão ataca antes de o tempo de cada jogo acabar.
    await send({ type: 'host.rule', gameId: 'boss', key: 'seconds', value: 10 });

    /** Joga pelo aparelho, com as mesmas respostas dos simulados. */
    const host = Object.assign(Object.create(Bot.prototype), { index: BOTS, answered: '', send });
    for (const id of games.filter((_, position) => position % ROOMS === index)) {
      await send({ type: 'vote', choice: id });
      await page.waitFor(`window.lastRoom.leadingVote === '${id}'`);
      // Quem estava no fim da lista começa a partida no topo.
      await page.evaluate(`scrollTo(0, document.body.scrollHeight)`);
      await send({ type: 'host.start' });
      await page.waitFor(`window.lastRoom.phase === 'playing'`);
      await page.waitFor('scrollY === 0');
      const deadline = Date.now() + (id === 'telephone' || id === 'shirts' ? ALBUM_MS : GAME_MS);
      let isOver = false;
      while (!isOver && Date.now() < deadline) {
        host.room = await page.evaluate('window.lastRoom');
        const { game, phase } = host.room;
        if (phase !== 'playing') break;
        const { turn, holder, artistId, operatorId, guideId, tellerId } = game;
        const isYours = [turn, holder, artistId, operatorId, guideId, tellerId];
        const isYourBoard = game.boards?.some(
          (board) => board.result === null && board.players[board.turn] === host.room.you,
        );
        const role = isYourBoard || isYours.includes(host.room.you) ? '-yours' : '';
        const task = game.task?.kind ? `-${game.task.kind}` : '';
        const isOpening = game.album && !game.album.isComplete;
        if (!isOpening) await check(`${id}-${game.phase}${role}${task}`);
        if (id === 'stop' && game.phase === 'reviewing' && !seen.has('stop-reviewing-last')) {
          await page.waitFor(`(() => {
            const next = [...document.querySelectorAll('.steps button')].at(-1);
            const isLast = next.innerText.trim() === ${JSON.stringify(t.stopDone)};
            if (!isLast) next.click();
            return isLast;
          })()`);
          await check('stop-reviewing-last');
        }
        isOver = game.phase === 'reveal';
        host.play(game);
        // O traço não gera um estado novo: é o "pronto" que faz os outros continuarem.
        if (game.task?.kind === 'draw' || `${id}-${game.phase}` === 'shirts-drawing')
          await send({ type: 'game.action', action: { type: 'seen' } });
        await sleep(100);
      }
      await send({ type: 'host.lobby' });
      await page.waitFor(`window.lastRoom.phase === 'lobby'`);
      // De volta ao salão, a lista está onde ficou.
      await page.waitFor('scrollY > 0');
    }
    if (index === 0) {
      await watchMatch(code, page, send);
      await showOnPanel(code, page);
    }
    problems.push(...page.errors);
  } finally {
    for (const bot of bots) bot.socket.close();
    await page.close();
  }
}

const started = Date.now();
const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: { ...process.env, PORT: String(PORT), CLIENT_DIR: '../dist', RELEASE: 'v0.0' },
});
killOnExit(server);
server.stderr.pipe(process.stderr);
try {
  await waitForOutput(server, server.stdout, /listening/);
  const results = await Promise.allSettled(Array.from({ length: ROOMS }, (_, i) => playRoom(i)));
  for (const { reason } of results) if (reason) problems.push(reason.message);
} finally {
  server.kill();
  if (server.exitCode === null) await once(server, 'exit');
}
if (report) await writeFile(report, auditReport().join('\n'));
if (process.env.HEIGHTS) await writeFile(process.env.HEIGHTS, tall.join('\n'));
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log(
  `Rooms without a panel ok in ${language}: ${seen.size} screens, ${Math.round((Date.now() - started) / 1000)} s`,
);
