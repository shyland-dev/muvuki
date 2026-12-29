// Regras de CSS do projeto: medidas só na unidade responsiva da ui e nenhuma propriedade abreviada.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import postcss from 'postcss';

const ROOT = join(import.meta.dirname, '../projects');
const LENGTH =
  /(?<![\w#-])[-+]?(?:\d+\.?\d*|\.\d+)(?:px|r?em|pt|pc|ch|ex|cm|mm|in|q|cap|ic|r?lh|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))\b/i;
const SHORTHAND =
  /^(?:margin|padding|border|background|font|inset|gap|flex|flex-flow|overflow|transition|animation|outline|list-style|text-decoration|columns|mask|grid|grid-(?:area|row|column|gap|template)|place-\w+|(?:margin|padding|inset)-(?:inline|block)|border-(?:top|right|bottom|left|color|width|style|radius|image|inline|block))$/;
/** Estilo colocado pelo código: `[style.width.px]`, `style="..."` ou `.style.width = '3px'`. */
const INLINE = /\[style\.[\w-]+\.(?!%|ms|s|deg)[a-z]+\]|\bstyle="[^"]*\d(?:px|r?em|v[wh])\b/;

export function problemsOf(css) {
  const problems = [];
  // `$` de SCSS e `//` não aparecem no projeto: o CSS com aninhamento passa direto pelo postcss.
  postcss.parse(css).walk((node) => {
    if (node.type === 'atrule' && LENGTH.test(node.params))
      problems.push(`@${node.name} ${node.params}`);
    if (node.type !== 'decl') return;
    if (LENGTH.test(node.value.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '')))
      problems.push(`${node.prop}: ${node.value}`);
    if (SHORTHAND.test(node.prop)) problems.push(`shorthand ${node.prop}`);
    if (/--responsive-unit/.test(node.value) || node.prop === '--responsive-unit')
      problems.push(`deprecated unit in ${node.prop}`);
  });
  return problems;
}

test('finds forbidden units and shorthands', () => {
  const css = `a { width: 3px; margin: 0; top: calc(1rem + 2%); color: #1e3; left: 0; height: 50% }
    @media (max-width: 40em) { a { transform: translateY(-60px) } }`;
  assert.equal(problemsOf(css).length, 5);
  assert.deepEqual(
    problemsOf('a { top: calc(var(--shy-responsive-unit) * 2); rotate: 3deg; margin-top: 10% }'),
    [],
  );
});

test('styles use only the responsive unit and no shorthands', async () => {
  const problems = [];
  let blocks = 0;
  for (const name of await readdir(ROOT, { recursive: true })) {
    if (!/\.(css|scss|ts|html|mjs)$/.test(name)) continue;
    const source = await readFile(join(ROOT, name), 'utf8');
    // Um trecho comum entra nos estilos por interpolação: é conferido onde foi escrito.
    const shared = [...source.matchAll(/^\s*\$\{(\w+)\};?$/gm)].map(([, constant]) => constant);
    const text = source.replace(/^\s*\$\{\w+\};?$/gm, '');
    const sheets = /\.s?css$/.test(name)
      ? [text]
      : [
          ...[...text.matchAll(/\bstyles: `([^`]*)`/g)].map(([, css]) => css),
          ...[...text.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(([, css]) => css),
          // Estilos comuns, exportados de um arquivo só deles.
          ...[...text.matchAll(/^export const \w+ = `([^`]*:host[^`]*)`/gm)].map(([, css]) => css),
          ...shared.map((constant) => text.split(`const ${constant} = \``)[1]?.split('`')[0] ?? ''),
        ];
    blocks += sheets.length;
    problems.push(...sheets.flatMap(problemsOf).map((problem) => `${name}: ${problem}`));
    const inline = INLINE.exec(text);
    if (inline) problems.push(`${name}: ${inline[0]}`);
  }
  assert.ok(blocks > 50, `only ${blocks} style blocks found`);
  assert.deepEqual(problems, []);
});

/** Um elemento pequeno cada, e só enquanto o tempo corre. */
const ENDLESS = ['countdown.ts', 'bomb-icon.ts', 'chairs-stage.scss', 'compat.scss'];

test('nothing moves without end: it makes the TVs stutter', async () => {
  const found = [];
  for (const name of await readdir(ROOT, { recursive: true }))
    if (/\.(css|scss|ts)$/.test(name) && !ENDLESS.some((allowed) => name.endsWith(allowed)))
      if (/animation-iteration-count: [^;]*infinite/.test(await readFile(join(ROOT, name), 'utf8')))
        found.push(name);
  assert.deepEqual(found, []);
});
