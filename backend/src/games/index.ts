import { EscopaGame } from './escopa.ts';
import { TrumpsGame } from './trumps.ts';
import { SevenHalfGame } from './seven-half.ts';
import { BidsGame } from './bids.ts';
import { LettersGame } from './letters.ts';
import { GreedGame } from './greed.ts';
import { SnakesGame } from './snakes.ts';
import { DotsGame } from './dots.ts';
import { MinesGame } from './mines.ts';
import { SlapGame } from './slap.ts';
import { CupsGame } from './cups.ts';
import { StatueGame } from './statue.ts';
import { ChairsGame } from './chairs.ts';
import { CodeGame } from './code.ts';
import { FlasksGame } from './flasks.ts';
import { PipesGame } from './pipes.ts';
import { SlideGame } from './slide.ts';
import { SudokuGame } from './sudoku.ts';
import type { GameId } from '@muvuki/shared';
import { BlackjackGame } from './blackjack.ts';
import { BluffGame } from './bluff.ts';
import { BombGame } from './bomb.ts';
import { BossGame } from './boss.ts';
import { ConquestGame } from './conquest.ts';
import { ShipGame } from './ship.ts';
import { FleetGame } from './fleet.ts';
import { TreasureGame } from './treasure.ts';
import { DetectiveGame } from './detective.ts';
import { AuctionGame } from './auction.ts';
import { TycoonGame } from './tycoon.ts';
import { SumoGame } from './sumo.ts';
import { RaceGame } from './race.ts';
import { DominoGame } from './domino.ts';
import { SpiesGame } from './spies.ts';
import { RpsGame } from './rps.ts';
import { CaveGame } from './cave.ts';
import { BridgeGame } from './bridge.ts';
import { UniqueGame } from './unique.ts';
import { DuelGame } from './duel.ts';
import { DefuseGame } from './defuse.ts';
import { EscapeGame } from './escape.ts';
import { FourGame } from './four.ts';
import { UltimateGame } from './ultimate.ts';
import { ChessGame } from './chess.ts';
import { CheckersGame } from './checkers.ts';
import { ReversiGame } from './reversi.ts';
import { TrucoGame } from './truco.ts';
import { GolfGame } from './golf.ts';
import { PokerGame } from './poker.ts';
import { DonkeyGame } from './donkey.ts';
import { BingoGame } from './bingo.ts';
import { HangmanGame } from './hangman.ts';
import { MillGame } from './mill.ts';
import { DartsGame } from './darts.ts';
import { BowlingGame } from './bowling.ts';
import { PegsGame } from './pegs.ts';
import { BriscolaGame } from './briscola.ts';
import { HeartsGame } from './hearts.ts';
import { CheatGame } from './cheat.ts';
import { OldMaidGame } from './old-maid.ts';
import { RummyGame } from './rummy.ts';
import { LudoGame } from './ludo.ts';
import { MancalaGame } from './mancala.ts';
import { PenaltyGame } from './penalty.ts';
import { PresidentGame } from './president.ts';
import { YachtGame } from './yacht.ts';
import { LiarGame } from './liar.ts';
import { SticksGame } from './sticks.ts';
import { MazeGame } from './maze.ts';
import { SilentGame } from './silent.ts';
import { GroupsGame } from './groups.ts';
import { QueensGame } from './queens.ts';
import { PathGame } from './path.ts';
import { SunsGame } from './suns.ts';
import { ShirtsGame } from './shirts.ts';
import { TalesGame } from './tales.ts';
import { TelephoneGame } from './telephone.ts';
import { StopGame } from './stop.ts';
import { TabooGame } from './taboo.ts';
import { TugGame } from './tug.ts';
import { TuneGame } from './tune.ts';
import {
  colorsGame,
  houseGame,
  likelyGame,
  mathGame,
  oddGame,
  quizGame,
  ratherGame,
  truthGame,
} from './choice-games.ts';
import { DrawGame } from './draw.ts';
import { FriendsGame } from './friends.ts';
import type { Game, GameContext } from './game.ts';
import { GuessGame } from './guess.ts';
import { ImpostorGame } from './impostor.ts';
import { LastCardGame } from './last-card.ts';
import { MemoryGame } from './memory.ts';
import { ReflexGame } from './reflex.ts';
import { SequenceGame } from './sequence.ts';
import { TapsGame } from './taps.ts';
import { WordGame } from './word.ts';

/** Para criar um minigame: uma classe `Game`, uma entrada aqui, uma em `GAMES` (shared) e as duas telas. */
export const GAME_FACTORIES: Record<GameId, (context: GameContext, now: number) => Game> = {
  guess: (context, now) => new GuessGame(context, now),
  impostor: (context, now) => new ImpostorGame(context, now),
  reflex: (context, now) => new ReflexGame(context, now),
  lastcard: (context, now) => new LastCardGame(context, now),
  blackjack: (context, now) => new BlackjackGame(context, now),
  quiz: quizGame,
  house: houseGame,
  word: (context, now) => new WordGame(context, now),
  sequence: (context, now) => new SequenceGame(context, now),
  math: mathGame,
  colors: colorsGame,
  likely: likelyGame,
  truth: truthGame,
  odd: oddGame,
  rather: ratherGame,
  bluff: (context, now) => new BluffGame(context, now, 'bluff'),
  quips: (context, now) => new BluffGame(context, now, 'quips'),
  stop: (context, now) => new StopGame(context, now),
  groups: (context, now) => new GroupsGame(context, now),
  queens: (context, now) => new QueensGame(context, now),
  taboo: (context, now) => new TabooGame(context, now, 'taboo'),
  mimic: (context, now) => new TabooGame(context, now, 'mimic'),
  whoami: (context, now) => new TabooGame(context, now, 'whoami'),
  suns: (context, now) => new SunsGame(context, now),
  sudoku: (context, now) => new SudokuGame(context, now),
  slide: (context, now) => new SlideGame(context, now),
  pipes: (context, now) => new PipesGame(context, now),
  flasks: (context, now) => new FlasksGame(context, now),
  code: (context, now) => new CodeGame(context, now),
  path: (context, now) => new PathGame(context, now),
  shirts: (context, now) => new ShirtsGame(context, now),
  tales: (context, now) => new TalesGame(context, now),
  telephone: (context, now) => new TelephoneGame(context, now),
  memory: (context, now) => new MemoryGame(context, now),
  taps: (context, now) => new TapsGame(context, now),
  bomb: (context, now) => new BombGame(context, now),
  defuse: (context, now) => new DefuseGame(context, now),
  tune: (context, now) => new TuneGame(context, now),
  escape: (context, now) => new EscapeGame(context, now),
  maze: (context, now) => new MazeGame(context, now),
  silent: (context, now) => new SilentGame(context, now),
  four: (context, now) => new FourGame(context, now),
  golf: (context, now) => new GolfGame(context, now),
  truco: (context, now) => new TrucoGame(context, now),
  president: (context, now) => new PresidentGame(context, now),
  yacht: (context, now) => new YachtGame(context, now),
  liar: (context, now) => new LiarGame(context, now),
  sticks: (context, now) => new SticksGame(context, now),
  ludo: (context, now) => new LudoGame(context, now),
  mancala: (context, now) => new MancalaGame(context, now),
  penalty: (context, now) => new PenaltyGame(context, now),
  donkey: (context, now) => new DonkeyGame(context, now),
  bingo: (context, now) => new BingoGame(context, now),
  hangman: (context, now) => new HangmanGame(context, now),
  mill: (context, now) => new MillGame(context, now),
  darts: (context, now) => new DartsGame(context, now),
  bowling: (context, now) => new BowlingGame(context, now),
  pegs: (context, now) => new PegsGame(context, now),
  briscola: (context, now) => new BriscolaGame(context, now),
  hearts: (context, now) => new HeartsGame(context, now),
  bids: (context, now) => new BidsGame(context, now),
  sevenhalf: (context, now) => new SevenHalfGame(context, now),
  trumps: (context, now) => new TrumpsGame(context, now),
  escopa: (context, now) => new EscopaGame(context, now),
  cheat: (context, now) => new CheatGame(context, now),
  oldmaid: (context, now) => new OldMaidGame(context, now),
  rummy: (context, now) => new RummyGame(context, now),
  poker: (context, now) => new PokerGame(context, now),
  mines: (context, now) => new MinesGame(context, now),
  dots: (context, now) => new DotsGame(context, now),
  chess: (context, now) => new ChessGame(context, now),
  checkers: (context, now) => new CheckersGame(context, now),
  reversi: (context, now) => new ReversiGame(context, now),
  ultimate: (context, now) => new UltimateGame(context, now),
  conquest: (context, now) => new ConquestGame(context, now),
  ship: (context, now) => new ShipGame(context, now),
  fleet: (context, now) => new FleetGame(context, now),
  treasure: (context, now) => new TreasureGame(context, now),
  detective: (context, now) => new DetectiveGame(context, now),
  auction: (context, now) => new AuctionGame(context, now),
  tycoon: (context, now) => new TycoonGame(context, now),
  sumo: (context, now) => new SumoGame(context, now),
  race: (context, now) => new RaceGame(context, now),
  domino: (context, now) => new DominoGame(context, now),
  spies: (context, now) => new SpiesGame(context, now),
  rps: (context, now) => new RpsGame(context, now),
  cave: (context, now) => new CaveGame(context, now),
  bridge: (context, now) => new BridgeGame(context, now),
  chairs: (context, now) => new ChairsGame(context, now),
  statue: (context, now) => new StatueGame(context, now),
  cups: (context, now) => new CupsGame(context, now),
  slap: (context, now) => new SlapGame(context, now),
  snakes: (context, now) => new SnakesGame(context, now),
  greed: (context, now) => new GreedGame(context, now),
  letters: (context, now) => new LettersGame(context, now),
  unique: (context, now) => new UniqueGame(context, now),
  duel: (context, now) => new DuelGame(context, now),
  tug: (context, now) => new TugGame(context, now),
  boss: (context, now) => new BossGame(context, now),
  draw: (context, now) => new DrawGame(context, now),
  friends: (context, now) => new FriendsGame(context, now),
};
