import type { GameId } from '@muvuki/shared';
import type { Game, GameContext } from './game.ts';
import { GuessGame } from './guess.ts';
import { ImpostorGame } from './impostor.ts';
import { ReflexGame } from './reflex.ts';

/** Para criar um minigame: uma classe `Game`, uma entrada aqui, uma em `GAMES` (shared) e as duas telas. */
export const GAME_FACTORIES: Record<GameId, (context: GameContext, now: number) => Game> = {
  guess: (context, now) => new GuessGame(context, now),
  impostor: (context, now) => new ImpostorGame(context, now),
  reflex: (context, now) => new ReflexGame(context, now),
};
