import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// Com a origem lida direto da sala, a jogada de outra pessoa apaga o que está sendo montado no aparelho.
test('what someone is choosing survives the moves of others', () => {
  const direct = /linkedSignal(?:<[^(]*>)?\(\s*(?:\(\)|\{\s*source:\s*\(\))/;
  const files = globSync('projects/player/src/**/*.ts', {
    cwd: new URL('..', import.meta.url).pathname,
  });
  assert.ok(files.length > 50);
  const wrong = files.filter((file) =>
    direct.test(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')),
  );
  assert.deepEqual(wrong, [], 'use `resetOn`');
});
