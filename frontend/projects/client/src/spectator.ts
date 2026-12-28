import { HANGMAN, WORD_TRIES, type GameView } from '@muvuki/shared';

/** Jogos com um tabuleiro só: sem painel, o aparelho de quem saiu já mostra a partida inteira. */
const SHARED_BOARDS: ReadonlySet<GameView['id']> = new Set([
  'chairs',
  'letters',
  'poker',
  'snakes',
  'sumo',
]);

/** Quem saiu da partida ou já terminou a rodada, e só tem a ganhar vendo os outros jogarem. */
export function isSpectating(game: GameView, playerId: string, hasScreen: boolean): boolean {
  if (game.players.length < 2 || (!hasScreen && SHARED_BOARDS.has(game.id))) return false;
  if ('alive' in game) return !game.alive.includes(playerId);
  // No resultado, o próprio aparelho já mostra tudo.
  if (game.phase === 'reveal') return false;
  const isYou = (item: { readonly playerId: string }) => item.playerId === playerId;
  switch (game.id) {
    case 'poker':
      return !!game.seats.find(isYou)?.isOut;
    case 'pegs':
      return !!game.seats.find(isYou)?.isDone;
    case 'word':
      return !!game.boards.find(isYou)?.solved || game.yourTries.length === WORD_TRIES;
    case 'hangman': {
      const board = game.boards.find(isYou);
      return !!board && (board.found === game.length || board.misses === HANGMAN.misses);
    }
    case 'groups': {
      const board = game.boards.find(isYou);
      return !!board && (board.timeMs !== null || !board.lives);
    }
    case 'queens':
    case 'suns':
    case 'path':
    case 'sudoku':
    case 'slide':
    case 'pipes':
    case 'flasks':
    case 'code': {
      const board = game.boards.find(isYou);
      return (
        !!board && (board.timeMs !== null || (game.id === 'code' && board.count === game.total))
      );
    }
    default:
      return false;
  }
}
