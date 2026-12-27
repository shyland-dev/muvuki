// Os sons e as músicas são dados escritos à mão: aqui se confere que nenhum veio torto.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { build } from 'esbuild';
import { GAME_IDS } from '@muvuki/shared';
import { BARS, SCENES, STEPS, STYLES, TUNES } from '../projects/client/src/audio/tunes.ts';

const { outputFiles } = await build({
  entryPoints: [join(import.meta.dirname, '../projects/client/src/audio/game-sounds.ts')],
  bundle: true,
  format: 'esm',
  write: false,
});
const { GAME_SOUNDS, voicesFor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`
);

test('every game opens with its own jingle and has sounds for its moves', () => {
  assert.deepEqual(Object.keys(GAME_SOUNDS).sort(), [...GAME_IDS].sort());
  const jingles = GAME_IDS.map((id) => JSON.stringify(voicesFor('start', id)));
  assert.equal(new Set(jingles).size, GAME_IDS.length);
  for (const id of GAME_IDS)
    for (const cue of ['start', 'flip', 'answer', 'right', 'wrong', 'round'])
      for (const voice of voicesFor(cue, id)) {
        const numbers = [voice.volume, voice.seconds, voice.at ?? 0, voice.note ?? voice.noise];
        assert.ok(numbers.every(Number.isFinite), `${id} ${cue}: ${JSON.stringify(voice)}`);
        assert.ok(voice.volume > 0 && voice.volume <= 0.9 && voice.seconds <= 2.5, `${id} ${cue}`);
      }
});

test('a right answer is still recognizable in every game', () => {
  const plain = voicesFor('right', null);
  for (const id of GAME_IDS)
    assert.deepEqual(voicesFor('right', id).slice(0, plain.length), plain, id);
});

test('every tune is complete, and every style has more than one', () => {
  for (const [index, tune] of TUNES.entries()) {
    assert.match(tune.chords, new RegExp(`^[1-7]{${BARS}}$`), `chords of ${index}`);
    assert.equal(tune.melody.length, BARS, `melody of ${index}`);
    for (const bar of tune.melody) assert.match(bar, /^[1-9.]{8}$/, `bar of ${index}`);
    for (const line of [tune.comping, tune.bass, tune.drums ?? 'khshkhsh'])
      assert.equal(line.length, STEPS, `line of ${index}`);
  }
  for (const list of [...Object.values(STYLES), SCENES.lobby]) assert.ok(list.length > 1);
  assert.equal(new Set(Object.values(STYLES).flat()).size, Object.values(STYLES).flat().length);
});
