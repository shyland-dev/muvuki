import type { GameView } from '@muvuki/shared';

/** Etapas em que o jogo só mostra o que aconteceu, ou pede outra coisa a quem já respondeu. */
const NOT_ASKING: ReadonlySet<string> = new Set([
  'reveal',
  'showing',
  'show',
  'mixing',
  'rolling',
  'moving',
  'slamming',
  'album',
]);

/** Quem já respondeu nesta etapa. Nulo quando ninguém precisa responder. */
export function doneOf(game: GameView): readonly string[] | null {
  if (game.phase === 'reveal') return null;
  if (game.id === 'tune') return game.phase === 'guessing' ? game.done : null;
  if (game.id === 'impostor') return game.phase === 'clues' ? null : game.done;
  if ('answered' in game) return game.answered;
  if ('done' in game) return game.done;
  if ('ready' in game) return game.ready;
  if (game.phase === 'choosing' && 'chosen' in game) return game.chosen;
  if (game.id === 'sumo') return game.phase === 'planning' ? game.planned : null;
  return null;
}

/** Se `id` já fez a parte dele. Inclui os jogos em que a mesa já mostra quem respondeu. */
export function hasPlayed(game: GameView, id: string): boolean {
  if (NOT_ASKING.has(game.phase)) return false;
  switch (game.id) {
    case 'cave':
    case 'bridge':
      return game.decided.includes(id);
    case 'rps':
      return game.pairs.some(({ players, ready }) => ready[players.indexOf(id)]);
    case 'trumps':
      return game.seats.some(({ playerId, isReady }) => playerId === id && isReady);
    case 'sticks':
      return (
        game.phase === 'hiding' &&
        game.seats.some(({ playerId, ready }) => playerId === id && ready)
      );
    case 'yacht':
      return game.seats.some(({ playerId, line }) => playerId === id && line !== null);
    case 'duel':
      return (
        game.phase === 'betting' &&
        game.bets.some(({ playerId, on }) => playerId === id && on !== null)
      );
    default:
      return !!doneOf(game)?.includes(id);
  }
}
