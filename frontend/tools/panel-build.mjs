// Pós-build do painel: baixa a sintaxe do JS e o CSS (inclusive o embutido nos componentes) para o Chromium 68.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { transform } from 'esbuild';
import ts from 'typescript';
import { lowerCss } from './legacy-css.mjs';

const dir = '../dist/panel';
const target = 'chrome68';

/** Converte as strings de `styles: [...]` que o compilador do Angular deixa no JS. */
function lowerEmbeddedStyles(code) {
  const source = ts.createSourceFile(
    'chunk.js',
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const edits = [];
  const visit = (node) => {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(source) === 'styles' &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      for (const item of node.initializer.elements) {
        if (!ts.isStringLiteralLike(item))
          throw new Error('non-string value in styles: the conversion must be reviewed');
        edits.push([item.getStart(source), item.end, JSON.stringify(lowerCss(item.text))]);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  for (const [start, end, text] of edits.reverse())
    code = code.slice(0, start) + text + code.slice(end);
  return { code, count: edits.length };
}

let styles = 0;
for (const name of await readdir(dir, { recursive: true })) {
  const file = join(dir, name);
  if (name.endsWith('.js')) {
    const result = lowerEmbeddedStyles(await readFile(file, 'utf8'));
    styles += result.count;
    await writeFile(
      file,
      (await transform(result.code, { target, format: 'esm', minify: true })).code,
    );
  } else if (name.endsWith('.css')) {
    const css = lowerCss(await readFile(file, 'utf8'));
    await writeFile(file, (await transform(css, { loader: 'css', target, minify: true })).code);
  } else if (name === 'index.html') {
    const html = await readFile(file, 'utf8');
    await writeFile(
      file,
      html.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => `<style>${lowerCss(css)}</style>`),
    );
  }
}
if (!styles)
  throw new Error('no component styles found: the Angular build output format has changed');
console.log(`Panel build ready for ${target}: ${styles} style blocks converted`);
