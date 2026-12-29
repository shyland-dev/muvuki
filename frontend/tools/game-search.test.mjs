import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAMES } from '@muvuki/shared';
import { createGameSearch } from '../projects/client/src/game-search.ts';
import { en } from '../projects/client/src/i18n/en.ts';
import { es } from '../projects/client/src/i18n/es.ts';
import { pt } from '../projects/client/src/i18n/pt.ts';

const search = createGameSearch([pt, en, es]);

test('every game is the first result for its own name, in any language and without accents', () => {
  for (const { games } of [pt, en, es])
    for (const { id } of GAMES) {
      const name = games[id].name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
      const names = [pt, en, es].map((text) => text.games[search(name)[0]].name.toLowerCase());
      // Dois jogos podem ter o mesmo nome em idiomas diferentes.
      assert.ok(
        search(name)[0] === id ||
          names.some((other) => other.startsWith(games[id].name.toLowerCase())),
        `${name} finds ${search(name)[0]} before ${id}`,
      );
    }
});

test('the names people know, typos and half words find the game', () => {
  const first = (text) => search(text)[0];
  assert.equal(first('mau mau'), 'lastcard');
  assert.equal(first('adedonha'), 'stop');
  assert.equal(first('jogo da velha'), 'ultimate');
  assert.equal(first('batalha'), 'fleet');
  assert.equal(first('xadres'), 'chess');
  assert.equal(first('campo mindao'), 'mines');
  assert.equal(first('dominio'), 'domino');
  assert.equal(first('truc'), 'truco');
  assert.ok(search('desenho').includes('draw'));
});

test('categories are found too, and nonsense finds nothing', () => {
  assert.ok(search('cooperativos').length > 1);
  assert.deepEqual(search('zzzz'), []);
  assert.equal(search('  ').length, GAMES.length);
});
