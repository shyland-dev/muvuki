// TVs fracas e navegadores limitados, no Chromium 68: armazenamento bloqueado, conexão presa ou bloqueada, efeitos
// leves e navegador que não roda o app. Também a criação de sala direto do site, em um Chromium atual.
// SCREENSHOTS=<pasta> grava as telas.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { currentChromium, openBrowser, waitForOutput } from './browser.mjs';
import { killOnExit } from './cleanup.mjs';

const PORT = 4496;
const ORIGIN = `http://localhost:${PORT}`;
const PANEL = { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false };
const DEVICE = { width: 360, height: 740, deviceScaleFactor: 2, mobile: true };
const shots = process.env.SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });

const chromium68 = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const tv = {
  binary: join(chromium68, 'chrome-linux/chrome'),
  env: { LD_LIBRARY_PATH: join(chromium68, 'libs/usr/lib/x86_64-linux-gnu') },
  args: ['--window-size=1920,1080', '--autoplay-policy=document-user-activation-required'],
};
const create = `document.querySelector('[data-testid="create"]')`;
const code = `(document.querySelector('[data-testid="code"]') || { innerText: '' }).innerText.trim()`;
/** Soma dos pixels do fundo: muda quando ele se move e é zero se nada foi desenhado. */
const pixels = `(() => {
  const canvas = document.querySelector('app-backdrop canvas');
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  return data.reduce((sum, value, index) => (sum + value * (index % 97)) % 1e9, 0);
})()`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Abre uma página com `source` rodando antes dela. */
async function withPage(name, browser, metrics, source, run) {
  // O Chromium 68 sem janela sobrepõe as letras nas capturas.
  const page = await openBrowser({ name, ...browser, headless: !shots || metrics.mobile });
  try {
    await page.send('Emulation.setDeviceMetricsOverride', metrics);
    await page.send('Page.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source });
    await run(page);
    if (page.errors.length) throw new Error(page.errors.join('\n'));
    if (shots) await page.screenshot(join(shots, `${name}.png`));
    console.log(`ok: ${name}`);
  } finally {
    await page.close();
  }
}

const socketStub = (body) => `{
  const Real = WebSocket;
  let count = 0;
  window.WebSocket = function (url) { count++; ${body} };
  window.WebSocket.OPEN = 1;
}`;

const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: { ...process.env, PORT: String(PORT), CLIENT_DIR: '../dist' },
});
killOnExit(server);
server.stderr.pipe(process.stderr);
await waitForOutput(server, server.stdout, /listening/);

const results = await Promise.allSettled([
  // Sem armazenamento, a queda da conexão não pode perder a sala.
  withPage(
    'blocked-storage',
    tv,
    PANEL,
    `for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, { get() { throw new Error('blocked'); } });
    ${socketStub('return (window.lastSocket = new Real(url));')}`,
    async (page) => {
      await page.goto(`${ORIGIN}/panel/`);
      await page.waitFor(`!!${create}`);
      await page.evaluate(`${create}.click()`);
      const room = await page.waitFor(code);
      const isNew = await page.evaluate(`(window.oldSocket = window.lastSocket).close(), true`);
      assert(isNew, 'the connection must drop');
      await page.waitFor(
        `window.lastSocket !== window.oldSocket && window.lastSocket.readyState === 1`,
      );
      await sleep(500);
      assert((await page.evaluate(code)) === room, 'the panel must return to the same room');
    },
  ),
  // A primeira conexão fica presa: a seguinte precisa acontecer sozinha.
  withPage(
    'stuck-connection',
    tv,
    PANEL,
    socketStub('return count === 1 ? { readyState: 0, close() {} } : new Real(url);'),
    async (page) => {
      await page.goto(`${ORIGIN}/panel/`);
      await page.waitFor(`!!${create}`);
      await page.evaluate(`${create}.click()`);
      await page.waitFor(code);
    },
  ),
  // A página abre e a conexão da sala não: o aviso diz isso e leva ao diagnóstico.
  withPage(
    'blocked-connection',
    tv,
    PANEL,
    socketStub(`const socket = { readyState: 3, close() {} };
      setTimeout(() => socket.onclose && socket.onclose({ code: 1006 }), 20);
      return socket;`),
    async (page) => {
      await page.goto(`${ORIGIN}/panel/`);
      await page.waitFor(`!!${create}`);
      await page.evaluate(`${create}.click()`);
      await page.waitFor(`!!document.querySelector('.notice a[href="compat"]')`);
      if (shots) await page.screenshot(join(shots, 'blocked-connection-home.png'));
      await page.evaluate(`document.querySelector('.notice a').click()`);
      await page.waitFor(
        `(document.querySelector('[data-testid="socket"]') || {}).innerText === 'falhou (1006)'`,
      );
      await page.waitFor(`/Fluidez: \\d+/.test(document.body.innerText)`);
    },
  ),
  // O fundo se move sobre o vídeo preto e para nos efeitos leves, que ficam guardados.
  withPage('light-effects', tv, PANEL, '', async (page) => {
    await page.goto(`${ORIGIN}/panel/`);
    await page.waitFor(`!!${create} && document.documentElement.dataset.awake === 'video'`);
    const effects = `document.querySelector('.effects')`;
    await page.evaluate(`${effects}.click()`);
    const first = await page.evaluate(pixels);
    assert(first > 0, 'the background must be drawn');
    await page.waitFor(`${pixels} !== ${first}`);
    if (shots) await page.screenshot(join(shots, 'full-effects.png'));
    await page.evaluate(`${effects}.click()`);
    await page.waitFor(`document.documentElement.hasAttribute('data-light')`);
    await sleep(200);
    const still = await page.evaluate(pixels);
    await sleep(500);
    assert((await page.evaluate(pixels)) === still, 'the light background must stand still');
    assert(still > 0, 'the light background must stay on the screen');
    assert(
      (await page.evaluate(`localStorage.getItem('muvuki.effects')`)) === 'light',
      'the choice must be saved',
    );
  }),
  // Com 1 GB os efeitos começam leves: continuam assim na TV lenta e viram completos na que dá conta.
  ...[
    ['small-memory-slow', 300, true],
    ['small-memory-smooth', 5, false],
  ].map(([name, frameMs, staysLight]) =>
    withPage(
      name,
      tv,
      PANEL,
      `Object.defineProperty(navigator, 'deviceMemory', { value: 1 });
      window.requestAnimationFrame = (run) => setTimeout(() => run(performance.now()), ${frameMs});`,
      async (page) => {
        const isLight = `document.documentElement.hasAttribute('data-light')`;
        await page.goto(`${ORIGIN}/panel/`);
        await page.waitFor(`!!${create}`);
        assert(await page.evaluate(isLight), 'a small TV must start with the light effects');
        await sleep(12_000);
        assert((await page.evaluate(isLight)) === staysLight, `light must be ${staysLight}`);
      },
    ),
  ),
  // Navegador que não consegue rodar o app: sem JavaScript, o aviso do HTML aparece.
  withPage('unsupported-browser', tv, PANEL, '', async (page) => {
    await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    await page.goto(`${ORIGIN}/panel/`);
    await sleep(2_000);
    const opacity = `getComputedStyle(document.querySelector('.boot')).opacity`;
    assert((await page.evaluate(opacity)) === '0', 'the notice must wait for the app');
    await page.waitFor(`${opacity} === '1'`);
  }),
  // "Jogar sem painel" no site já é a escolha: só faltam o nome e um toque.
  withPage('create-from-site', currentChromium(), DEVICE, '', async (page) => {
    await page.goto(`${ORIGIN}/`);
    await page.waitFor(`!!document.querySelector('.button.devices')`);
    await page.evaluate(`document.querySelector('.button.devices').click()`);
    await page.waitFor(`!!${create}`);
    assert(
      !(await page.evaluate(`!!document.querySelector('input[name="code"]')`)),
      'the creation must not ask for a code',
    );
    await page.evaluate(`(() => {
      const input = document.querySelector('input[name="name"]');
      input.value = 'Ana';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await page.waitFor(`!${create}.disabled`);
    if (shots) await page.screenshot(join(shots, 'create-form.png'));
    await page.evaluate(`${create}.click()`);
    const room = await page.waitFor(code);
    await page.waitFor(`location.pathname === '/play/${room}'`);
  }),
]);
server.kill();
await once(server, 'exit');
const failures = results.filter(({ status }) => status === 'rejected');
for (const { reason } of failures) console.error(reason);
if (failures.length) process.exit(1);
console.log('Weak TVs ok');
