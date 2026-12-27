// Site público em um Chromium atual: todos os endereços do sitemap respondem, e as páginas não têm
// erro de JS, imagem quebrada nem rolagem lateral, do celular à TV.
// CHROMIUM=<caminho> escolhe o navegador. SCREENSHOTS=<pasta> grava uma tela por página e tamanho.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, globSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { openBrowser, waitForOutput } from './browser.mjs';

const PORT = 4480;
const ORIGIN = `http://localhost:${PORT}`;
const PAGES = ['/', '/en/', '/es/', '/jogos/domino', '/en/games/maze', '/nada'];
const SIZES = [
  [320, 568],
  [390, 844],
  [740, 360],
  [820, 1180],
  [1366, 768],
  [1920, 1080],
];
const shots = process.env.SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });

const binary = [
  process.env.CHROMIUM,
  '/usr/bin/google-chrome',
  ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux64/chrome')),
].find((path) => path && existsSync(path));
if (!binary) throw new Error('No current Chromium found: set CHROMIUM');
const libraries = join(homedir(), '.cache/muvuki/chromium-68/libs/usr/lib/x86_64-linux-gnu');
const env = binary.startsWith('/usr/') ? {} : { LD_LIBRARY_PATH: libraries };

const problems = [];
const server = spawn(process.execPath, ['../backend/src/main.ts'], {
  env: { ...process.env, PORT: String(PORT), CLIENT_DIR: '../dist' },
});
server.stderr.pipe(process.stderr);
let page;
try {
  await waitForOutput(server, server.stdout, /listening/);
  const sitemap = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>https:\/\/muvuki\.party(.+?)<\/loc>/g)].map(
    ([, path]) => path,
  );
  for (const path of [...paths, '/robots.txt', '/llms.txt', '/images/share.png', '/favicon.ico']) {
    const { status, redirected } = await fetch(ORIGIN + path);
    if (status !== 200 || redirected) problems.push(`${path} answers ${status}`);
  }

  page = await openBrowser({ name: 'site', binary, env });
  await page.send('Page.enable');
  for (const path of PAGES) {
    await page.goto(ORIGIN + path);
    // A cada volta, porque uma imagem fora da tela pode chegar ao HTML depois da primeira.
    await page.waitFor(`(() => {
      const images = [...document.images];
      for (const image of images) image.loading = 'eager';
      return document.readyState === 'complete' && images.every((image) => image.complete);
    })()`);
    const broken = await page.evaluate(
      '[...document.images].filter((image) => !image.naturalWidth).map((image) => image.src)',
    );
    problems.push(...broken.map((src) => `image not loaded on ${path}: ${src}`));
    for (const [width, height] of SIZES) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await page.waitFor(`screen.width === ${width}`);
      const extra = await page.evaluate(`document.documentElement.scrollWidth - ${width}`);
      if (extra > 1) problems.push(`${width}x${height} overflows on ${path}: ${extra}px`);
      const name = `${path.replaceAll('/', '_')}-${width}.png`;
      if (shots) await page.screenshot(join(shots, name));
    }
  }
  problems.push(...page.errors);
  console.log(
    `Site checked: ${paths.length} addresses, ${PAGES.length} pages in ${SIZES.length} sizes`,
  );
} finally {
  await page?.close();
  server.kill();
  if (server.exitCode === null) await once(server, 'exit');
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
