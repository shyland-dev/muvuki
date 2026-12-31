import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

/** Uma conferência de mentira: um processo com um filho, como o navegador, e uma pasta com um arquivo. */
const CHECK = `
  import { spawn } from 'node:child_process';
  import { writeFileSync } from 'node:fs';
  import { killOnExit, temporaryFolder } from '${new URL('./cleanup.mjs', import.meta.url)}';
  const folder = temporaryFolder('muvuki-check-');
  writeFileSync(folder + '/file', '');
  const child = spawn('sh', ['-c', 'sleep 60 & echo $!; wait'], { detached: true });
  killOnExit(child, { detached: true });
  process.stdin.once('data', () => { throw new Error('crash'); });
  process.stdin.unref();
  child.stdout.once('data', (pid) => console.log(JSON.stringify([folder, child.pid, Number(pid)])));
`;

const isRunning = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

async function start(command, args, options) {
  const check = spawn(command, args, { ...options, stdio: ['pipe', 'pipe', 'ignore'] });
  const [line] = await once(check.stdout, 'data');
  const [folder, ...pids] = JSON.parse(line);
  assert(existsSync(folder) && pids.every(isRunning));
  const isClean = async () => {
    for (let i = 0; i < 100 && (existsSync(folder) || pids.some(isRunning)); i++) await sleep(50);
    return !existsSync(folder) && !pids.some(isRunning);
  };
  return { check, isClean };
}

const node = (code) => [process.execPath, ['--input-type=module', '-e', code]];

for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
])
  test(`${signal} leaves no process or folder behind`, async () => {
    const { check, isClean } = await start(...node(CHECK));
    const exit = once(check, 'exit');
    // O npm repassa o sinal, e ele chega mais de uma vez.
    for (let i = 0; i < 20 && check.exitCode === null; i++) {
      check.kill(signal);
      await sleep(1);
    }
    assert.deepEqual(await exit, [code, null]);
    assert(await isClean());
  });

test('a crash leaves no process or folder behind', async () => {
  const { check, isClean } = await start(...node(CHECK));
  check.stdin.write('crash');
  assert.deepEqual(await once(check, 'exit'), [1, null]);
  assert(await isClean());
});

test('a check left alone by npm stops', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'muvuki-npm-'));
  // Como na raiz do repositório: um `npm run` que chama outro.
  const scripts = { outer: 'npm run inner --silent', inner: 'node check.mjs' };
  await writeFile(join(folder, 'package.json'), JSON.stringify({ scripts }));
  await writeFile(join(folder, 'check.mjs'), CHECK);
  try {
    const { check, isClean } = await start('npm', ['run', 'outer', '--silent'], { cwd: folder });
    check.kill('SIGTERM');
    assert(await isClean());
  } finally {
    await rm(folder, { recursive: true });
  }
});
