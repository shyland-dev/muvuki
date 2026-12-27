import { RANKING, type ScoreEntry } from '@muvuki/shared';

/** O que uma partida rendeu a um perfil. */
export interface MatchGain {
  readonly profileId: number;
  readonly points: number;
  readonly won: boolean;
}

/**
 * Pontos do ranking em uma partida. `profileOf` devolve nulo para robôs e para quem não tem perfil.
 * Só conta com dois perfis diferentes, e só entre pessoas: vencer robôs não sobe ninguém.
 */
export function gainsOf(
  scores: readonly ScoreEntry[],
  profileOf: (playerId: string) => number | null,
  isCoop: boolean,
): MatchGain[] {
  // O mesmo perfil em dois aparelhos conta uma vez só, pelo melhor resultado.
  const people = new Map<number, number>();
  for (const { playerId, points } of scores) {
    const id = profileOf(playerId);
    if (id !== null) people.set(id, Math.max(points, people.get(id) ?? 0));
  }
  if (people.size < 2) return [];
  const all = [...people.values()];
  const best = Math.max(...all);
  const isTied = all.every((points) => points === best);
  return [...people].map(([profileId, points]) => {
    if (points <= 0) return { profileId, points: 0, won: false };
    // No cooperativo, todos venceram juntos: quem ajudou mais não passa na frente.
    const won = isCoop || (points === best && !isTied);
    const beaten = isCoop ? 0 : all.filter((other) => other < points).length;
    return {
      profileId,
      points: RANKING.played + RANKING.beaten * beaten + (won ? RANKING.won : 0),
      won,
    };
  });
}
