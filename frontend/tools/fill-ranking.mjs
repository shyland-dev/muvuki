import { Profiles } from '../../backend/src/profiles.ts';

/** Um ranking com gente deste mês e uma pessoa de um mês antigo. */
export function fillRanking(file) {
  const profiles = new Profiles(file);
  const names = ['Fernandinha Souza', 'Ana', 'Bia', 'Caio', 'Duda', 'Eva', 'Gil', 'Hugo'];
  for (let index = 0; index < 13; index++) {
    const name = names[index % names.length];
    const { id } = profiles.identify(`${index}`.padEnd(43, 'x'), name, 'fox', 'check');
    const at = Date.now() - (index === 12 ? 40 * 86_400_000 : 0);
    profiles.addMatch([{ profileId: id, points: 190 - index * 13, won: index < 5 }], at);
  }
  profiles.close();
}
