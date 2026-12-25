// Abre o build da TV no Chromium 68 real e falha se houver erro de JS ou se a tela não funcionar.
// O binário fica fora do repo: defina CHROMIUM_68 ou rode tools/tv-chromium.sh.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const base = process.env.CHROMIUM_68 ?? join(homedir(), '.cache/muvuki/chromium-68');
const port = 4390;
const url = `http://localhost:${port}/`;

const server = spawn(process.execPath, ['tools/tv-server.mjs', String(port)], {
  stdio: ['ignore', 'pipe', 'inherit'],
});
await new Promise((resolve, reject) => {
  server.stdout.once('data', resolve);
  server.once('exit', () => reject(new Error('the test server did not start')));
});

async function open(...args) {
  const profile = await mkdtemp(join(tmpdir(), 'muvuki-tv-'));
  const flags = [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1920,1080',
    '--enable-logging=stderr',
    '--virtual-time-budget=5000',
    `--user-data-dir=${profile}`,
  ];
  const child = spawn(join(base, 'chrome-linux/chrome'), [...flags, ...args, url], {
    env: { ...process.env, LD_LIBRARY_PATH: join(base, 'libs/usr/lib/x86_64-linux-gnu') },
    timeout: 30_000,
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => (stdout += chunk));
  child.stderr.on('data', (chunk) => (stderr += chunk));
  const exit = await new Promise((resolve, reject) =>
    child.once('close', (code, signal) => resolve(signal ?? code)).once('error', reject),
  );
  await rm(profile, { recursive: true, force: true });
  if (!stdout.includes('<app-root')) {
    throw new Error(`Chromium 68 returned no page (exit: ${exit})\n${stderr.slice(-3000)}`);
  }
  return {
    stdout,
    errors: stderr.split('\n').filter((line) => /CONSOLE.*(Error|ERROR)/.test(line)),
  };
}

try {
  // Sem captura de tela: o headless do Chromium 68 sobrepõe as letras da JetBrains Mono, o que não ocorre com janela.
  const dom = await open('--dump-dom');
  const read = (id) => new RegExp(`data-testid="${id}"[^>]*>([^<]*)`).exec(dom.stdout)?.[1];
  const problems = [...dom.errors];
  if (read('engine') !== '68') problems.push(`expected engine 68, got ${read('engine')}`);
  if (read('socket') !== 'ok') problems.push(`WebSocket: ${read('socket')}`);
  if (!(Number(read('seconds')) > 0))
    problems.push(`signals do not update the screen: ${read('seconds')}`);
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else
    console.log(`Chromium 68: no errors, WebSocket ok, screen updating (${read('seconds')} s)`);
} finally {
  server.kill();
}
