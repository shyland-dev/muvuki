// Salas abertas: cria uma pública e uma com senha, acha as duas na lista, erra e acerta a senha, confere o painel e sai de uma partida.
// CHECK_LANGUAGE=pt|en|es escolhe o idioma. SCREENSHOTS=<pasta> grava as telas. LANDSCAPE=1 deita o aparelho.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { en } from '../projects/client/src/i18n/en.ts';
import { es } from '../projects/client/src/i18n/es.ts';
import { pt } from '../projects/client/src/i18n/pt.ts';
import { currentChromium, openBrowser, waitForOutput } from './browser.mjs';
import { fillRanking } from './fill-ranking.mjs';
import { auditReport, auditScreen } from './screen-audit.mjs';

const language = process.env.CHECK_LANGUAGE ?? 'pt';
const t = { pt, en, es }[language];
const PORT = 4500 + ['pt', 'en', 'es'].indexOf(language);
const ORIGIN = `http://localhost:${PORT}`;
const [width, height] = process.env.LANDSCAPE ? [740, 360] : [360, 740];
const DEVICE = { width, height, deviceScaleFactor: 2, mobile: true };
const SIZES = [
  [320, 568],
  [740, 360],
  [820, 1180],
  [1366, 768],
  [width, height],
];
const PASSWORD = 'bolo de milho';
const shots = process.env.SCREENSHOTS;
/** `THEME=light` confere o tema claro, e `AUDIT=<arquivo>` guarda o que a auditoria achou em cada tela. */
const { THEME: theme = 'dark', AUDIT: report } = process.env;
if (shots) await mkdir(shots, { recursive: true });
const { binary, env } = currentChromium();
const problems = [];

async function openDevice(name, isScreen = false) {
  const page = await openBrowser({ name, binary, env });
  await page.send('Page.enable');
  if (!isScreen) await page.send('Emulation.setDeviceMetricsOverride', DEVICE);
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('muvuki.language', '${language}');
    localStorage.setItem('shy-theme', '${theme}');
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
  const type = (field, value) =>
    page.waitFor(`(() => {
      const input = document.querySelector('input[name="${field}"]');
      if (!input) return false;
      input.value = ${JSON.stringify(value)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
  const click = (selector) =>
    page.waitFor(`(() => {
      const target = document.querySelector(${JSON.stringify(selector)});
      if (!target || target.disabled) return false;
      target.click();
      return true;
    })()`);
  const shows = (text) =>
    page.waitFor(`document.body?.innerText.includes(${JSON.stringify(text)})`);
  const check = async (label) => {
    await page.waitFor('[...document.images].every((image) => image.complete)');
    if (shots) {
      await sleep(400);
      await page.screenshot(join(shots, `rooms-${label}.png`));
    }
    if (isScreen) return;
    if (report) await auditScreen(page, theme, label);
    for (const [wide, tall] of SIZES) {
      const size = { ...DEVICE, width: wide, height: tall };
      await page.send('Emulation.setDeviceMetricsOverride', size);
      await page.waitFor(`screen.width === ${wide}`);
      await sleep(60);
      const extra = await page.evaluate(`document.documentElement.scrollWidth - ${wide}`);
      if (extra > 1) problems.push(`${wide}x${tall} overflows on ${label}: ${extra}px`);
    }
  };
  const say = (message) =>
    page.evaluate(`window.lastSocket.send(${JSON.stringify(JSON.stringify(message))})`);
  const create = async (person, access, password) => {
    await page.goto(`${ORIGIN}/play/new`);
    await type('name', person);
    await click(`[data-testid="access-${access}"]`);
    if (password) await type('password', password);
    await check(`create-${access}`);
    await click('[data-testid="create"]');
    return page.waitFor('window.lastRoom?.code');
  };
  return { page, type, click, shows, check, say, create };
}

async function run() {
  const pages = await Promise.all([
    openDevice('host'),
    openDevice('locked'),
    openDevice('guest'),
    openDevice('panel', true),
  ]);
  const [host, locked, guest, panel] = pages;
  try {
    const list = `document.querySelectorAll('.room').length`;
    await guest.page.goto(`${ORIGIN}/play/rooms`);
    await guest.shows(t.noRooms);
    await guest.check('empty');
    // O menu vai de uma página à outra, e o apelido digitado continua lá.
    await guest.click('[data-testid="nav-join"]');
    await guest.type('name', 'Fernandinha');
    await guest.check('join');
    await guest.click('[data-testid="nav-new"]');
    await guest.page.waitFor(
      `document.querySelector('input[name="name"]')?.value === 'Fernandinha'`,
    );
    if (await guest.page.evaluate(`document.querySelectorAll('nav [aria-current]').length !== 1`))
      problems.push('the menu should mark one page');
    await guest.click('[data-testid="nav-rooms"]');
    await guest.shows(t.noRooms);

    await panel.page.goto(`${ORIGIN}/panel/`);
    await guest.click('[data-testid="nav-new"]');
    await checkStale(guest, 'new');
    await guest.click('[data-testid="nav-rooms"]');
    await checkStale(panel, 'panel');

    const [open, secret] = await Promise.all([
      host.create('Ana', 'public'),
      locked.create('Fernandinha', 'password', PASSWORD),
    ]);
    // A lista se atualiza sozinha.
    await guest.page.waitFor(`${list} === 2`);
    await guest.check('list');

    // O nome do projeto leva ao início, mas dentro da sala pergunta antes.
    await host.click('[data-testid="home"]');
    await host.shows(t.goHomeSure);
    await host.check('leaving');
    const [stay, asks] = [
      'shy-prompt-dialog button',
      `!!document.querySelector('shy-prompt-dialog')`,
    ];
    await host.click(stay);
    await host.page.waitFor(`!(${asks})`);
    // O voltar do navegador fecha o painel aberto. Sem nenhum, pergunta antes de sair.
    await host.click('[data-testid="leave-menu"]');
    await host.check('leave-lobby');
    await host.page.waitFor(`!!document.querySelector('.drawer')`);
    await host.page.evaluate('history.back()');
    await host.page.waitFor(`!document.querySelector('.drawer')`);
    if (await host.page.evaluate(asks)) problems.push('back should only close the drawer');
    await host.page.evaluate('history.back()');
    await host.shows(t.goHomeSure);
    await host.click(stay);
    await host.page.waitFor(`!(${asks}) && location.pathname === '/play/${open}'`);

    // Com senha: a lista já avisa, e a errada não entra.
    await guest.click(`.room[href$="${secret}"]`);
    await guest.type('name', 'Ana');
    await guest.type('password', 'errada');
    await guest.click('form button[type="submit"]');
    await guest.shows(t.errors.wrong_password);
    await guest.check('wrong-password');
    await guest.type('password', PASSWORD);
    await guest.click('form button[type="submit"]');
    await guest.page.waitFor(`window.lastRoom?.code === '${secret}'`);
    const tagOf = `window.lastRoom.players.find(({ id }) => id === window.lastRoom.you).tag`;
    const tag = await guest.page.waitFor(tagOf);

    // O painel só vê o campo da senha depois de o servidor pedir.
    await panel.page.goto(`${ORIGIN}/panel/`);
    await panel.page.waitFor(`!!document.querySelector('app-show-room input')`);
    const show = (password) =>
      panel.page.evaluate(`(() => {
        const [code, field] = document.querySelectorAll('app-show-room input');
        code.value = '${secret}';
        field.value = ${JSON.stringify(password)};
        document.querySelector('app-show-room button').click();
      })()`);
    await show('');
    await panel.shows(t.errors.password_needed);
    await panel.check('panel-password');
    await show(PASSWORD);
    await panel.page.waitFor(`window.lastRoom?.code === '${secret}'`);
    // Quem já mostrou a sala volta sem digitar de novo.
    await panel.page.evaluate('window.lastRoom = null');
    await panel.page.send('Page.reload');
    await panel.page.waitFor(`window.lastRoom?.code === '${secret}'`);

    // O painel desliga as animações sozinho e avisa; o dono liga à força e desliga pelo aparelho.
    const isLight = `document.documentElement.dataset.light !== undefined`;
    if (await panel.page.evaluate(isLight)) problems.push('a good panel should have animations');
    const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
    await panel.page.send('Emulation.setEmulatedMedia', { features });
    await panel.page.send('Page.reload');
    await panel.shows(t.lightReasons.calm);
    await panel.check('panel-light');
    await locked.shows(t.lightReasons.calm);
    await locked.check('light');
    await locked.click('app-light-notice button');
    await panel.page.waitFor(
      `!(${isLight}) && !document.querySelector('[data-testid="light-notice"]')`,
    );
    await locked.page.waitFor(`!document.querySelector('app-light-notice')`);
    await panel.check('panel-forced');
    await locked.page.evaluate(
      `document.querySelectorAll('details').forEach((item) => (item.open = true))`,
    );
    await locked.check('panel-effects');
    await locked.click('.effect-choices button:last-child');
    await panel.page.waitFor(isLight);

    // Mesmo apelido em outra sala: a etiqueta é a do aparelho, e é diferente da outra pessoa.
    await guest.page.evaluate(`localStorage.removeItem('muvuki.player')`);
    await guest.page.goto(`${ORIGIN}/play/${open}`);
    await guest.type('name', 'Bia');
    await guest.click('form button[type="submit"]');
    await guest.page.waitFor(`window.lastRoom?.code === '${open}'`);
    if (tag === (await host.page.evaluate(tagOf))) problems.push('two people share a tag');

    // Conversa, etiqueta e silenciar.
    await guest.click('[data-testid="chat"]');
    await guest.type('message', 'entra em golpe.com');
    await guest.click('.drawer form button');
    await guest.shows('•••');
    await host.click('[data-testid="chat"]');
    await host.shows('entra em •••');
    await host.check('chat');
    await host.click('[data-testid="close"]');
    await host.click('[data-testid="people"]');
    await host.click('.mute');
    await host.shows(t.unmute);
    await host.check('people');
    await host.click('[data-testid="close"]');
    await host.click('[data-testid="chat"]');
    await host.shows(t.chatEmpty);
    await host.click('[data-testid="close"]');

    await checkLeaving(host, guest);

    // O dono fecha a sala: ela sai da lista.
    await host.page.evaluate(
      `document.querySelectorAll('details').forEach((item) => (item.open = true))`,
    );
    await host.click('[data-testid="access-code"]');
    await host.check('settings');
    await host.click('[data-testid="save-access"]');
    await host.page.waitFor(`window.lastRoom.access === 'code'`);
    const { rooms } = await (await fetch(`${ORIGIN}/api/rooms`)).json();
    if (rooms.length !== 1 || rooms[0].code !== secret)
      problems.push(`the list should only have ${secret}: ${JSON.stringify(rooms)}`);
    await locked.page.evaluate('history.back()');
    await locked.shows(t.goHomeSure);
    await locked.page.evaluate('history.back()');
    await locked.page.waitFor(`location.pathname === '/' && !!document.querySelector('.menu')`);
    await checkRanking(guest, locked);
    for (const { page } of pages) problems.push(...page.errors);
  } finally {
    await Promise.all(pages.map(({ page }) => page.close()));
  }
}

/** Uma página parada fora das salas descobre a versão nova ao voltar a aparecer e só recarrega se a pessoa quiser. */
async function checkStale({ page, click, check, shows }, label) {
  const own = `document.querySelector('meta[name="version"]')?.content`;
  await page.waitFor(own);
  await page.evaluate(`(() => {
    window.isSamePage = true;
    document.querySelector('meta[name="version"]').content = 'old';
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  await shows(t.updates.stale);
  await check(`stale-${label}`);
  if (!(await page.evaluate('window.isSamePage'))) problems.push(`${label} reloaded on its own`);
  await click('[data-testid="update-now"]');
  await page.waitFor(`!window.isSamePage && ![undefined, 'old'].includes(${own})`);
  await page.waitFor(
    `!!document.querySelector('main') && !document.querySelector('[data-update]')`,
  );
}

/** Sair só da partida e voltar, sair da sala e retomar a vaga com outro nome, e a partida sem gente bastante. */
async function checkLeaving(host, guest) {
  const people = [host, guest];
  const play = async (choice) => {
    for (const person of people) await person.say({ type: 'vote', choice });
    for (const phase of ['guide', 'playing']) {
      for (const person of people) await person.say({ type: 'ready', ready: true });
      await guest.page.waitFor(`window.lastRoom.phase === '${phase}'`);
    }
  };
  const isOut = `window.lastRoom.players.find(({ id }) => id === window.lastRoom.you).sitsOut`;
  await play('quiz');
  const you = await guest.page.evaluate('window.lastRoom.you');
  await guest.click('[data-testid="leave-menu"]');
  await guest.check('leave');
  await guest.click('[data-testid="leave-match"]');
  if (await guest.page.evaluate(isOut)) problems.push('leaving the match should ask first');
  await guest.click('[data-testid="leave-match"]');
  await guest.shows(t.matchLeft);
  await guest.check('match-left');
  await guest.click('[data-testid="back-to-match"]');
  await guest.page.waitFor(`!${isOut} && !document.querySelector('[data-testid="back-to-match"]')`);

  await guest.click('[data-testid="leave-menu"]');
  await guest.click('[data-testid="leave-room"]');
  await guest.click('[data-testid="leave-room"]');
  await host.page.waitFor(`window.lastRoom.former.length === 1`);
  await guest.type('name', 'Beatriz');
  await guest.click('form button[type="submit"]');
  await guest.page.waitFor(
    `window.lastRoom.you === '${you}' && window.lastRoom.players.some(({ name }) => name === 'Beatriz')`,
  );
  await host.say({ type: 'host.lobby' });
  await guest.page.waitFor(`window.lastRoom.phase === 'lobby'`);

  await play('four');
  await guest.say({ type: 'match.sit', isOut: true });
  await host.shows(t.endedEarly);
  await host.check('ended-early');
  await host.say({ type: 'host.lobby' });
  await host.page.waitFor(`window.lastRoom.phase === 'lobby'`);
}

/** O ranking, o perfil levado para outro aparelho por link e o perfil apagado. */
async function checkRanking(guest, other) {
  const ownTag = `document.querySelector('[data-testid="own"] .tag')?.textContent`;
  await guest.page.goto(`${ORIGIN}/play/ranking`);
  await guest.page.waitFor(`document.querySelectorAll('.entries li').length === 12`);
  await guest.check('ranking');
  await guest.click('[data-testid="period-last"]');
  await guest.page.waitFor(`document.querySelectorAll('.entries li').length === 1`);
  await guest.click('[data-testid="period-all"]');
  await guest.page.waitFor(`document.querySelectorAll('.entries li').length === 13`);
  await guest.check('ranking-all');
  await guest.click('[data-testid="move"]');
  await guest.check('profile-link');
  const tag = await guest.page.waitFor(ownTag);

  const key = await guest.page.evaluate(`localStorage.getItem('muvuki.key')`);
  await other.page.goto(`${ORIGIN}/play/ranking#key=${key}`);
  await other.page.waitFor(`!!document.querySelector('.offer .lead')`);
  if (await other.page.evaluate('location.hash')) problems.push('the key stays in the address');
  await other.check('profile-offer');
  await other.click('[data-testid="accept"]');
  await other.page.waitFor(`${ownTag} === ${JSON.stringify(tag)}`);

  await other.click('[data-testid="delete"]');
  await other.click('[data-testid="delete-sure"]');
  await other.page.waitFor(`!document.querySelector('[data-testid="own"]')`);
  await other.page.goto(`${ORIGIN}/play/ranking#key=${key.slice(1)}`);
  await other.shows(t.profileBadLink);
}

const started = Date.now();
const folder = await mkdtemp(join(tmpdir(), 'muvuki-rooms-'));
const dataFile = join(folder, 'muvuki.db');
fillRanking(dataFile);
const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    CLIENT_DIR: '../dist',
    RELEASE: 'v0.0',
    DATA_FILE: dataFile,
  },
});
server.stderr.pipe(process.stderr);
try {
  await waitForOutput(server, server.stdout, /listening/);
  await run();
} catch (error) {
  problems.push(error.message);
} finally {
  server.kill();
  if (server.exitCode === null) await once(server, 'exit');
  await rm(folder, { recursive: true });
}
if (report) await writeFile(report, auditReport().join('\n'));
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log(`Open rooms ok in ${language}: ${Math.round((Date.now() - started) / 1000)} s`);
