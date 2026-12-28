// Gera o site público em `dist/site`: início e uma página por jogo, em três idiomas, em HTML puro e sem JavaScript.
// Os nomes, descrições e guias são os mesmos do jogo. Mudou um texto lá, muda aqui.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { build, transform } from 'esbuild';
import { renderSite } from '../projects/site/pages.mjs';
import { lowerCss } from './legacy-css.mjs';

const out = '../dist/site';
await rm(out, { recursive: true, force: true });
for (const [path, content] of renderSite()) {
  const file = join(out, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
await cp('projects/brand/icons', out, { recursive: true });
await cp('projects/client/games', join(out, 'game-icons'), { recursive: true });
await cp('projects/client/flags', join(out, 'flags'), { recursive: true });
await cp('projects/site/images', join(out, 'images'), { recursive: true });

// A página inicial também precisa abrir no navegador das TVs antigas.
const file = join(out, 'site.css');
const { outputFiles } = await build({
  entryPoints: ['projects/site/site.css'],
  outfile: file,
  bundle: true,
  write: false,
  loader: { '.woff2': 'file' },
  assetNames: 'fonts/[name]',
});
for (const { path, contents, text } of outputFiles) {
  await mkdir(dirname(path), { recursive: true });
  const isCss = path.endsWith('.css');
  await writeFile(
    path,
    isCss
      ? (await transform(lowerCss(text), { loader: 'css', target: 'chrome68', minify: true })).code
      : contents,
  );
}
console.log(`Site ready: ${[...renderSite().keys()].length} files`);
