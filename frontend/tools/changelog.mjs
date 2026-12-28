// Sem argumentos, grava o `CHANGELOG.md`. Com `version`, mostra a versão mais nova; com `notes`, o texto da release dela.
// `notes v0.48` mostra o de outra versão. Sem dependências: o workflow roda antes de instalar qualquer coisa.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { CHANGELOG } from '../projects/site/changelog.mjs';

export const notesOf = ({ changes }) => changes.map(([text]) => `- ${text}`).join('\n');

export const renderChangelog = () =>
  [
    '# Changelog',
    'O que mudou em cada versão. O mesmo texto aparece em [muvuki.party/novidades](https://muvuki.party/novidades) e nas [releases](https://github.com/shyland-dev/muvuki/releases).',
    ...CHANGELOG.map(
      (entry) =>
        `## ${entry.version}: ${entry.title[0]}\n\n_${entry.date.split('-').reverse().join('/')}_\n\n${notesOf(entry)}`,
    ),
  ].join('\n\n') + '\n';

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [action, version = CHANGELOG[0].version] = process.argv.slice(2);
  const entry = CHANGELOG.find((item) => item.version === version);
  if (!entry) throw new Error(`Unknown version: ${version}`);
  if (action === 'version') console.log(entry.version);
  else if (action === 'title') console.log(`${entry.version}: ${entry.title[0]}`);
  else if (action === 'notes') console.log(notesOf(entry));
  else await writeFile(new URL('../../CHANGELOG.md', import.meta.url), renderChangelog());
}
