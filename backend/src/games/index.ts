import type { GameId } from '@muvuki/shared';
import { BlackjackGame } from './blackjack.ts';
import { colorsGame, higherGame, likelyGame, mathGame, quizGame } from './choice-games.ts';
import type { Game, GameContext } from './game.ts';
import { GuessGame } from './guess.ts';
import { ImpostorGame } from './impostor.ts';
import { LastCardGame } from './last-card.ts';
import { ReflexGame } from './reflex.ts';
import { SequenceGame } from './sequence.ts';
import { WordGame } from './word.ts';

/** Para criar um minigame: uma classe `Game`, uma entrada aqui, uma em `GAMES` (shared) e as duas telas. */
export const GAME_FACTORIES: Record<GameId, (context: GameContext, now: number) => Game> = {
  guess: (context, now) => new GuessGame(context, now),
  impostor: (context, now) => new ImpostorGame(context, now),
  reflex: (context, now) => new ReflexGame(context, now),
  lastcard: (context, now) => new LastCardGame(context, now),
  blackjack: (context, now) => new BlackjackGame(context, now),
  higher: higherGame,
  quiz: quizGame,
  word: (context, now) => new WordGame(context, now),
  sequence: (context, now) => new SequenceGame(context, now),
  math: mathGame,
  colors: colorsGame,
  likely: likelyGame,
};
