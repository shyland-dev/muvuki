import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { GAME_IDS } from '@muvuki/shared';
import { GAME_PAGES } from '../projects/site/games.mjs';
import { ORIGIN, renderSite } from '../projects/site/pages.mjs';

const site = renderSite();
const pages = [...site].filter(([path]) => path.endsWith('.html') && path !== '404.html');
const urlOf = (path) =>
  `${ORIGIN}/${path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`;

test('every game has its page in every language', () => {
  assert.deepEqual(Object.keys(GAME_PAGES).sort(), [...GAME_IDS].sort());
  assert.equal(pages.length, 3 * (GAME_IDS.length + 1));
});

test('every page has its own title and description, and is in the sitemap', () => {
  const pick = (pattern) => pages.map(([, html]) => pattern.exec(html)?.[1]);
  const titles = pick(/<title>(.+?)<\/title>/);
  const descriptions = pick(/<meta name="description" content="(.+?)"/);
  for (const values of [titles, descriptions]) {
    assert.ok(values.every(Boolean));
    assert.equal(new Set(values).size, pages.length);
  }
  for (const [path, html] of pages) {
    assert.ok(site.get('sitemap.xml').includes(`<loc>${urlOf(path)}</loc>`), path);
    assert.ok(html.includes(`<link rel="canonical" href="${urlOf(path)}"`), path);
  }
});

test('structured data is valid JSON', () => {
  for (const [path, html] of pages) {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/gs)];
    assert.ok(blocks.length, path);
    for (const [, json] of blocks) JSON.parse(json);
  }
});

test('every internal link leads somewhere', () => {
  const isServed = (link) => {
    const path = link.split('#')[0].slice(1);
    if (/^(panel|play)\//.test(path)) return true;
    if (path.includes('.')) {
      const name = path.replace('game-icons/', '');
      const folders = ['site/', 'brand/', 'brand/icons/', 'client/games/'];
      return folders.some((folder) =>
        existsSync(new URL(`../projects/${folder}${name}`, import.meta.url)),
      );
    }
    return site.has(`${path}.html`) || site.has(`${path}index.html`);
  };
  const links = [...site.values()].flatMap((html) =>
    [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map(([, link]) => link),
  );
  assert.deepEqual(
    [...new Set(links)].filter((link) => !isServed(link)),
    [],
  );
});
