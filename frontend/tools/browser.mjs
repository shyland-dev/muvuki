// Controle mínimo de um Chromium pelo protocolo de depuração (DevTools), sem dependências.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, globSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { killOnExit, temporaryFolder } from './cleanup.mjs';

const TIMEOUT_MS = 20_000;
const DESKTOP_WIDTH = 1366;

/** Espera um texto na saída do processo e devolve o resultado da regex. */
export function waitForOutput(child, stream, pattern) {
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

/** Um Chromium atual, com as bibliotecas que o `legacy-chromium.sh` baixa para quem não as tem no sistema. */
export function currentChromium() {
  const legacy = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
  const binary = [
    process.env.CHROMIUM,
    '/usr/bin/google-chrome',
    ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux64/chrome')),
  ].find((path) => path && existsSync(path));
  if (!binary) throw new Error('No current Chromium found: set CHROMIUM');
  const env = binary.startsWith('/usr/')
    ? {}
    : { LD_LIBRARY_PATH: join(legacy, 'libs/usr/lib/x86_64-linux-gnu') };
  return { binary, env };
}

/** Abre o navegador e devolve a página, com os erros de JS acumulados em `errors`. */
export async function openBrowser({ name, binary, env = {}, args = [], headless = true }) {
  const profile = temporaryFolder('muvuki-check-');
  const browser = spawn(
    binary,
    [
      ...(headless ? ['--headless'] : []),
      '--no-sandbox',
      '--no-first-run',
      '--disable-gpu',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      ...args,
      'about:blank',
    ],
    { env: { ...process.env, ...env }, detached: true },
  );
  killOnExit(browser, { detached: true });
  const close = async () => {
    if (browser.exitCode === null && browser.signalCode === null) {
      browser.kill();
      await once(browser, 'exit');
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };

  try {
    const [, devtools] = await waitForOutput(
      browser,
      browser.stderr,
      /DevTools listening on ws:\/\/([^/]+)\//,
    );
    // Com a máquina ocupada, o navegador responde antes de a aba existir.
    let tab;
    for (let attempt = 0; !tab && attempt < 50; attempt++) {
      if (attempt) await new Promise((resolve) => setTimeout(resolve, 100));
      const targets = await (await fetch(`http://${devtools}/json`)).json();
      tab = targets.find((target) => target.type === 'page');
    }
    if (!tab) throw new Error(`${name}: the browser opened no tab`);
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    await once(socket, 'open');

    const pending = new Map();
    const errors = [];
    let lastId = 0;
    socket.on('message', (data) => {
      const { id, method, params, result, error } = JSON.parse(data);
      if (id) pending.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
      if (method === 'Runtime.exceptionThrown') {
        const { exception, text } = params.exceptionDetails;
        errors.push(`${name}: ${exception?.description ?? text}`);
      }
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
        errors.push(`${name}: ${params.args.map((arg) => arg.description ?? arg.value).join(' ')}`);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        pending.set(++lastId, resolve);
        socket.send(JSON.stringify({ id: lastId, method, params }));
      });
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
      });
      if (exceptionDetails) throw new Error(`${name}: ${exceptionDetails.exception?.description}`);
      return result.value;
    };
    await send('Runtime.enable');

    return {
      errors,
      send,
      evaluate,
      goto: (url) => send('Page.navigate', { url }),
      /** Muda a tela. A partir da largura de um notebook, com mouse; abaixo dela, com toque. */
      async setScreen(metrics) {
        const mobile = metrics.width < DESKTOP_WIDTH;
        await send('Emulation.setDeviceMetricsOverride', {
          deviceScaleFactor: 1,
          screenWidth: metrics.width,
          screenHeight: metrics.height,
          ...metrics,
          mobile,
        });
        // A barra de rolagem do desktop esconderia o que passa da largura.
        await send('Emulation.setScrollbarsHidden', { hidden: true });
        await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
      },
      /** Espera a expressão ficar verdadeira na página. */
      async waitFor(expression, timeout = TIMEOUT_MS) {
        const deadline = Date.now() + timeout;
        while (Date.now() < deadline) {
          if (errors.length) throw new Error(errors.join('\n'));
          // No meio de uma troca de página não há resposta: a página nova responde na próxima volta.
          const value = await evaluate(expression).catch((error) => {
            if (!/navigated or closed|context was destroyed/i.test(error.message)) throw error;
          });
          if (value) return value;
          await sleep(50);
        }
        const text = await evaluate('document.body.innerText');
        throw new Error(`${name}: timeout waiting for ${expression}\npage text:\n${text}`);
      },
      async screenshot(file) {
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(file, Buffer.from(data, 'base64'));
      },
      async close() {
        socket.close();
        await close();
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}
