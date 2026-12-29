import { Profiles } from '../../backend/src/profiles.ts';

/** Um ranking com gente deste mês e uma pessoa de o mês passado. */
export function fillRanking(file) {
  const profiles = new Profiles(file);
  const names = ['Fernandinha Souza', 'Ana', 'Bia', 'Caio', 'Duda', 'Eva', 'Gil', 'Hugo'];
  // O último dia do mês passado, no horário de Brasília.
  const lastMonth = new Date(Date.now() - 3 * 3_600_000).setUTCDate(0);
  for (let index = 0; index < 13; index++) {
    const name = names[index % names.length];
    const { id } = profiles.identify(`${index}`.padEnd(43, 'x'), name, 'fox', 'check');
    const at = index === 12 ? lastMonth : Date.now();
    profiles.addMatch([{ profileId: id, points: 190 - index * 13, won: index < 5 }], at);
  }
  profiles.close();
}
