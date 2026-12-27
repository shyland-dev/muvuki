import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { GAME_IDS } from '@muvuki/shared';

test('every game has its icon', async () => {
  const files = await readdir(new URL('../projects/client/games', import.meta.url));
  assert.deepEqual(files.sort(), GAME_IDS.map((id) => `${id}.svg`).sort());
});
