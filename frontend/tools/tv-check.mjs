// Abre o build da TV no Chromium 68 real e falha se houver erro de JS ou se a tela não funcionar.
// O binário fica fora do repo: rode tools/tv-chromium.sh ou defina CHROMIUM_68.
// Sem captura de tela: o headless do Chromium 68 sobrepõe as letras de algumas fontes, o que não ocorre com janela.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';

const TIMEOUT_MS = 20_000;
const base = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const port = 4390;

/** Espera um texto na saída do processo e devolve o resultado da regex. */
function waitForOutput(child, stream, pattern) {
  return new Promise((resolve, reject) => {
    let output = '';
    const fail = (reason) => reject(new Error(`${reason}\n${output.slice(-3000)}`));
    const timer = setTimeout(() => fail(`timeout waiting for ${pattern}`), TIMEOUT_MS);
    stream.on('data', (chunk) => {
      output += chunk;
      const match = pattern.exec(output);
      if (!match) return;
      clearTimeout(timer);
      resolve(match);
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      fail(`process exited early (${signal ?? code})`);
    });
  });
}

/** Cliente mínimo do protocolo de depuração do Chromium. */
async function connect(url) {
  const socket = new WebSocket(url);
  await once(socket, 'open');
  const pending = new Map();
  const errors = [];
  let lastId = 0;
  socket.on('message', (data) => {
    const { id, method, params, result } = JSON.parse(data);
    if (id) pending.get(id)?.(result);
    if (method === 'Runtime.exceptionThrown') {
      const { exception, text } = params.exceptionDetails;
      errors.push(exception?.description ?? text);
    }
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      errors.push(params.args.map((arg) => arg.description ?? arg.value).join(' '));
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      pending.set(++lastId, resolve);
      socket.send(JSON.stringify({ id: lastId, method, params }));
    });
  return { send, errors, close: () => socket.close() };
}

const READ_STATE = `JSON.stringify(['engine', 'socket', 'seconds'].map((id) => {
  const element = document.querySelector('[data-testid="' + id + '"]');
  return element && element.textContent;
}))`;

const profile = await mkdtemp(join(tmpdir(), 'muvuki-tv-'));
const server = spawn(process.execPath, ['tools/tv-server.mjs', String(port)]);
let browser;
let page;
try {
  await waitForOutput(server, server.stdout, /http:/);
  browser = spawn(
    join(base, 'chrome-linux/chrome'),
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--window-size=1920,1080',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { env: { ...process.env, LD_LIBRARY_PATH: join(base, 'libs/usr/lib/x86_64-linux-gnu') } },
  );
  const [, devtools] = await waitForOutput(
    browser,
    browser.stderr,
    /DevTools listening on ws:\/\/([^/]+)\//,
  );
  const targets = await (await fetch(`http://${devtools}/json`)).json();
  page = await connect(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await page.send('Runtime.enable');
  await page.send('Page.navigate', { url: `http://localhost:${port}/` });

  let state = [];
  const deadline = Date.now() + TIMEOUT_MS;
  const isReady = ([engine, socket, seconds]) =>
    engine === '68' && socket === 'ok' && Number(seconds) >= 2;
  while (!isReady(state) && !page.errors.length && Date.now() < deadline) {
    await sleep(250);
    const { result } = await page.send('Runtime.evaluate', { expression: READ_STATE });
    state = JSON.parse(result.value ?? '[]');
  }

  const [engine, socket, seconds] = state;
  if (page.errors.length || !isReady(state)) {
    console.error(
      [...page.errors, `engine: ${engine}, WebSocket: ${socket}, seconds: ${seconds}`].join('\n'),
    );
    process.exitCode = 1;
  } else console.log('Chromium 68: no errors, WebSocket ok, screen updating');
} finally {
  page?.close();
  server.kill();
  if (browser && browser.exitCode === null && browser.signalCode === null) {
    browser.kill();
    await once(browser, 'exit');
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
