// Gera as listas de palavras aceitas na Palavra Secreta, a partir de dicionários do Hunspell.
// Uso: node tools/word-lists.mjs <pasta com dictionary-pt, dictionary-en e dictionary-es extraídos>
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const LENGTH = 5;
const output = new URL('../src/games/word-lists/', import.meta.url);
const [folder] = process.argv.slice(2);
if (!folder) throw new Error('Informe a pasta dos dicionários');

/** Regras de flexão, por marca. Só o que as três línguas usam. */
function readAffixes(text) {
  const affixes = new Map();
  const special = {};
  for (const line of text.split('\n')) {
    const [kind, flag, a, b, condition] = line.trim().split(/\s+/);
    if (['NEEDAFFIX', 'ONLYINCOMPOUND', 'FORBIDDENWORD'].includes(kind)) special[kind] = flag;
    if (kind !== 'PFX' && kind !== 'SFX') continue;
    // A primeira linha de cada marca diz só se ela combina com a do outro lado.
    if (!affixes.has(flag)) {
      affixes.set(flag, { kind, crosses: a === 'Y', rules: [] });
      continue;
    }
    const [add, next = ''] = b.split('/');
    const pattern = condition && condition !== '.' ? condition : '';
    affixes.get(flag).rules.push({
      strip: a === '0' ? '' : a,
      add: add === '0' ? '' : add,
      next: [...next],
      test: new RegExp(kind === 'SFX' ? `${pattern}$` : `^${pattern}`, 'u'),
    });
  }
  return { affixes, special };
}

function* inflect(word, flags, affixes, kind, onlyCrossing = false) {
  for (const flag of flags) {
    const affix = affixes.get(flag);
    if (affix?.kind !== kind || (onlyCrossing && !affix.crosses)) continue;
    for (const { strip, add, next, test } of affix.rules) {
      if (!test.test(word)) continue;
      if (kind === 'SFX' && word.endsWith(strip))
        yield { word: word.slice(0, word.length - strip.length) + add, next, affix };
      if (kind === 'PFX' && word.startsWith(strip))
        yield { word: add + word.slice(strip.length), next, affix };
    }
  }
}

function expand(dictionary, { affixes, special }) {
  const words = new Set();
  const add = (word) => {
    // Com maiúscula é nome próprio ou sigla.
    if (!/^\p{Ll}+$/u.test(word)) return;
    const plain = word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    if (new RegExp(`^[A-Z]{${LENGTH}}$`).test(plain)) words.add(plain);
  };
  for (const line of dictionary.split('\n').slice(1)) {
    const [entry] = line.trim().split(/\s+/);
    const [word, marks = ''] = entry.split('/');
    const flags = [...marks];
    if (!word || flags.includes(special.FORBIDDENWORD) || flags.includes(special.ONLYINCOMPOUND))
      continue;
    if (!flags.includes(special.NEEDAFFIX)) add(word);
    for (const suffixed of inflect(word, flags, affixes, 'SFX')) {
      add(suffixed.word);
      for (const twice of inflect(suffixed.word, suffixed.next, affixes, 'SFX')) add(twice.word);
      if (suffixed.affix.crosses)
        for (const both of inflect(suffixed.word, flags, affixes, 'PFX', true)) add(both.word);
    }
    for (const prefixed of inflect(word, flags, affixes, 'PFX')) add(prefixed.word);
  }
  return [...words].sort();
}

for (const language of ['pt', 'en', 'es']) {
  const source = join(folder, `dictionary-${language}`);
  const [aff, dic] = await Promise.all(
    ['index.aff', 'index.dic'].map((name) => readFile(join(source, name), 'utf8')),
  );
  const words = expand(dic, readAffixes(aff));
  await writeFile(new URL(`${language}.txt`, output), `${words.join('\n')}\n`);
  await copyFile(join(source, 'license'), new URL(`${language}.LICENSE.txt`, output));
  console.log(language, words.length);
}
