// Sem argumentos, grava o `CHANGELOG.md`. Com `version`, mostra a versão mais nova; com `notes`, o texto da release dela.
// `notes v0.48` junta tudo o que veio depois da v0.48. Sem dependências: o workflow roda antes de instalar qualquer coisa.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { CHANGELOG } from '../projects/site/changelog.mjs';

export const notesOf = ({ changes }) => changes.map(([text]) => `- ${text}`).join('\n');

/** O que mudou depois da versão `previous`, que é a última release. Sem ela, só a versão mais nova. */
export function notesSince(previous) {
  const index = CHANGELOG.findIndex(({ version }) => version === previous);
  const entries = CHANGELOG.slice(0, Math.max(1, index));
  if (entries.length === 1) return notesOf(entries[0]);
  return entries
    .map((entry) => `### ${entry.version}: ${entry.title[0]}\n\n${notesOf(entry)}`)
    .join('\n\n');
}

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
  const [action, previous] = process.argv.slice(2);
  const [{ version, title }] = CHANGELOG;
  if (action === 'version') console.log(version);
  else if (action === 'title') console.log(title[0]);
  else if (action === 'notes') console.log(notesSince(previous));
  else await writeFile(new URL('../../CHANGELOG.md', import.meta.url), renderChangelog());
}
