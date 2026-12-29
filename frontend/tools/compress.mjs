// Fim do build: grava ao lado de cada arquivo de texto as versões comprimidas que o servidor entrega prontas.
// Comprimir aqui, uma vez e no máximo, poupa o Raspberry Pi e divide por quatro o que cada aparelho baixa.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const DIST = '../dist';
/** Abaixo disto o ganho não paga outro arquivo. */
const MIN_BYTES = 1_000;
const brotli = promisify(brotliCompress);
const zip = promisify(gzip);

let [before, after] = [0, 0];
const names = await readdir(DIST, { recursive: true });
await Promise.all(
  names
    .filter((name) => /\.(js|css|svg|json|webmanifest)$/.test(name))
    .map(async (name) => {
      const file = join(DIST, name);
      const data = await readFile(file);
      if (data.length < MIN_BYTES) return;
      const small = await brotli(data, {
        params: { [constants.BROTLI_PARAM_SIZE_HINT]: data.length },
      });
      await Promise.all([
        writeFile(`${file}.br`, small),
        writeFile(`${file}.gz`, await zip(data, { level: 9 })),
      ]);
      before += data.length;
      after += small.length;
    }),
);
const kilobytes = (bytes) => `${Math.round(bytes / 1000)} kB`;
console.log(`Compressed: ${kilobytes(before)} to ${kilobytes(after)}`);
