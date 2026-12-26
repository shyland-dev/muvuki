import type { Award, AwardKind, HighlightKind } from '@muvuki/shared';
import type { Tally } from './games/tally.ts';

interface Rule {
  readonly award: AwardKind;
  readonly kind: HighlightKind;
  /** `share`: a parte do total. `least`: ganha o menor valor. */
  readonly by?: 'share' | 'least' | 'leastShare';
  /** Abaixo disso é sorte, não destaque. */
  readonly min?: number;
}

/** Na ordem de importância: quem já tem um prêmio não leva outro. */
const RULES: readonly Rule[] = [
  { award: 'champion', kind: 'gamesWon' },
  { award: 'genius', kind: 'right', by: 'share', min: 5 },
  { award: 'fastest', kind: 'averageTime', by: 'least', min: 3 },
  { award: 'liar', kind: 'fooled' },
  { award: 'detective', kind: 'foundImpostor' },
  { award: 'sharp', kind: 'closest' },
  { award: 'lucky', kind: 'handsWon', by: 'share', min: 3 },
  { award: 'artist', kind: 'drawn', by: 'share' },
  { award: 'nerves', kind: 'survived', by: 'share', min: 3 },
  { award: 'shield', kind: 'blocks', min: 3 },
  { award: 'strength', kind: 'pulls', min: 5 },
  { award: 'cat', kind: 'reaction', by: 'least' },
  { award: 'elephant', kind: 'longest' },
  { award: 'fingers', kind: 'taps' },
  { award: 'hasty', kind: 'falseStarts' },
  { award: 'unlucky', kind: 'right', by: 'leastShare', min: 5 },
];

/** Um prêmio para cada um, a partir do que a festa inteira anotou. */
export function giveAwards(
  playerIds: readonly string[],
  tally: Tally,
  keyOf: (id: string) => string,
): Award[] {
  const winners = new Map<string, AwardKind>();
  for (const { award, kind, by, min = 1 } of RULES) {
    const values = playerIds.flatMap((playerId) => {
      const mark = tally.markOf(keyOf(playerId), kind);
      if (!mark) return [];
      const isShare = by === 'share' || by === 'leastShare';
      if ((isShare ? mark.of : by === 'least' ? mark.count : mark.value) < min) return [];
      return [{ playerId, value: isShare ? mark.value / mark.of : tally.valueOf(kind, mark) }];
    });
    const sign = by === 'least' || by === 'leastShare' ? 1 : -1;
    const [best, second] = values.sort((a, b) => sign * (a.value - b.value));
    // Empate não é destaque.
    if (!best || winners.has(best.playerId) || best.value === second?.value) continue;
    winners.set(best.playerId, award);
  }
  return playerIds.map((playerId) => ({ playerId, kind: winners.get(playerId) ?? 'spirit' }));
}
