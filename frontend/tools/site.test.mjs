import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GAME_IDS } from '@muvuki/shared';
import { GAME_PAGES } from '../projects/site/games.mjs';
import { CHANGELOG } from '../projects/site/changelog.mjs';
import { SITE } from '../projects/site/texts.mjs';
import { ORIGIN, renderSite } from '../projects/site/pages.mjs';
import { notesOf, notesSince, renderChangelog } from './changelog.mjs';

const site = renderSite();
const pages = [...site].filter(([path]) => path.endsWith('.html') && path !== '404.html');
const urlOf = (path) =>
  `${ORIGIN}/${path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`;

test('every game has its page in every language', () => {
  assert.deepEqual(Object.keys(GAME_PAGES).sort(), [...GAME_IDS].sort());
  assert.equal(pages.length, 3 * (GAME_IDS.length + 2));
});

// O que cada pessoa usa para jogar é "o aparelho": pode ser qualquer um com navegador.
test('the site says device, not phone', () => {
  const word = /\b(celular(es)?|m[óo]vil(es)?|smartphones?|(cell ?)?phones?)\b(?! number)/i;
  for (const [path, content] of site)
    if (typeof content === 'string') assert.doesNotMatch(content, word, path);
});

// Regra do projeto: o README e o site mostram sempre todos os jogos. O site sai de `GAMES`; o README, do comando abaixo.
test('the README lists every game: run npm run build:showcase -w frontend', () => {
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes(`**${GAME_IDS.length} jogos**`));
  const rows = [...readme.matchAll(/games\/(\w+)\.svg".*?\*\*(.+?)\*\*/g)];
  assert.deepEqual(
    rows.map(([, id, name]) => `${id}: ${name}`).sort(),
    GAME_IDS.map((id) => `${id}: ${SITE.pt.app.games[id].name}`).sort(),
  );
});

test('CHANGELOG.md is up to date: run npm run build:changelog -w frontend', () => {
  const file = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
  assert.equal(file.replaceAll('\r\n', '\n'), renderChangelog());
  const numbers = CHANGELOG.map(({ version }) => Number(/^v0\.(\d+)$/.exec(version)?.[1]));
  assert.deepEqual(
    numbers,
    [...new Set(numbers)].sort((a, b) => b - a),
  );
  for (const { date, title, changes } of CHANGELOG) {
    assert.match(date, /^\d{4}-\d\d-\d\d$/);
    for (const texts of [title, ...changes]) {
      assert.equal(texts.length, Object.keys(SITE).length);
      assert.ok(texts.every(Boolean));
    }
  }
});

test('release notes gather everything since the last release', () => {
  const [newest, second, third] = CHANGELOG;
  assert.equal(notesSince(second.version), notesOf(newest));
  assert.equal(notesSince(newest.version), notesOf(newest));
  const notes = notesSince(third.version);
  for (const entry of [newest, second]) assert.ok(notes.includes(notesOf(entry)));
  assert.ok(!notes.includes(notesOf(third)));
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
      const folders = ['site/', 'brand/', 'brand/icons/', 'client/games/', 'client/'];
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
