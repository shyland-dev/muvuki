// Uma conferência interrompida não deixa navegador, servidor nem pasta temporária para trás.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { constants, tmpdir } from 'node:os';
import { join } from 'node:path';

const PARENT_CHECK_MS = 500;
const children = new Set();
const folders = new Set();

/** Encerra o processo junto com a conferência. Com `detached` no `spawn`, encerra também os filhos dele. */
export function killOnExit(child, { detached = false } = {}) {
  children.add({ child, detached });
  return child;
}

/** Uma pasta temporária, apagada no fim da conferência. */
export function temporaryFolder(prefix) {
  const folder = mkdtempSync(join(tmpdir(), prefix));
  folders.add(folder);
  return folder;
}

process.on('exit', () => {
  for (const { child, detached } of children) {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) continue;
    try {
      process.kill(detached ? -child.pid : child.pid, 'SIGKILL');
    } catch {
      // Já tinha acabado.
    }
  }
  for (const folder of folders) {
    try {
      // O navegador ainda pode gravar por um instante depois de encerrado.
      rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch (error) {
      console.error(`${folder} was not removed: ${error.message}`);
    }
  }
});

// `on`, e não `once`: no Ctrl+C o npm repassa o sinal, e o segundo não pode interromper a limpeza.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
  process.on(signal, () => process.exit(128 + constants.signals[signal]));

/** De quem o processo é filho, e o comando dele. Vazio fora do Linux ou se ele já acabou. */
function inspect(pid) {
  try {
    const parent = Number(/\) \S (\d+)/.exec(readFileSync(`/proc/${pid}/stat`, 'utf8'))[1]);
    const command = readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' ');
    return { parent, command };
  } catch {
    return {};
  }
}

/** Do pai desta conferência até o `npm run` mais externo: na raiz do repositório, um npm chama outro. */
function npmChain() {
  const chain = [];
  let length = 0;
  for (let pid = process.ppid; pid > 1; pid = inspect(pid).parent) {
    chain.push(pid);
    if (/^npm (run|exec)|npm-cli\.js/.test(inspect(pid).command)) length = chain.length;
  }
  return chain.slice(0, length);
}

// Um SIGTERM no `npm run` encerra só o npm e não chega aqui: a conferência percebe que ficou sozinha.
const chain = npmChain();
if (chain.length)
  setInterval(() => {
    const isWhole = chain.every(
      (pid, i) => (i ? inspect(chain[i - 1]).parent : process.ppid) === pid,
    );
    if (!isWhole) process.exit(128 + constants.signals.SIGTERM);
  }, PARENT_CHECK_MS).unref();
