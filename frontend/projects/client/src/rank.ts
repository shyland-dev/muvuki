import type { PlayerView } from '@muvuki/shared';

/** Posição no placar: quem empata divide a mesma. */
export function rank(players: readonly PlayerView[]): (PlayerView & { position: number })[] {
  return [...players]
    .sort((a, b) => b.score - a.score)
    .map((player) => ({
      ...player,
      position: players.filter((other) => other.score > player.score).length + 1,
    }));
}
