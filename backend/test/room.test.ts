import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type {
  AuctionView,
  BossView,
  BridgeView,
  CaveView,
  ChoiceView,
  ClientMessage,
  CloseReason,
  ConquestView,
  DetectiveView,
  DominoView,
  DrawView,
  DuelView,
  ErrorCode,
  EscapeClue,
  EscapeView,
  FleetView,
  FourView,
  GameAction,
  GameId,
  GameView,
  ImpostorView,
  MazeView,
  RaceView,
  RpsView,
  RoomView,
  ServerMessage,
  ShipView,
  SilentView,
  SpiesView,
  SumoView,
  TreasureView,
  TugView,
  TycoonView,
  UltimateBoard,
  TableView,
  LiarView,
  PokerView,
  PresidentView,
  SticksView,
  TrucoView,
  UltimateView,
  UniqueView,
  Vote,
} from '@muvuki/shared';
import {
  type BingoView,
  type BowlingView,
  type BriscolaView,
  type CardTableView,
  type CheatView,
  type HeartsView,
  type OldMaidView,
  type RummyView,
  type SuitCard,
  type PegsView,
  type DartsView,
  type DonkeyView,
  type HangmanView,
  type MillView,
  GAMES,
  LANGUAGES,
  LIMITS,
  MEMORY_PAIRS,
  REACTIONS,
  TOURNAMENT,
  openCells,
  type SeenQuestions,
} from '@muvuki/shared';
import { frameScore, knock, BowlingGame } from '../src/games/bowling.ts';
import { beatsLead, BriscolaGame } from '../src/games/briscola.ts';
import { HeartsGame, heartsOptions, penaltyOf } from '../src/games/hearts.ts';
import { CheatGame, cheatRank } from '../src/games/cheat.ts';
import { OldMaidGame, dropPairs } from '../src/games/old-maid.ts';
import { RummyGame, bestMelds, isMeld } from '../src/games/rummy.ts';
import { jump, pegSteps, PEG_BOARDS, PegsGame } from '../src/games/pegs.ts';
import { giveAwards } from '../src/awards.ts';
import { GROUP_SETS } from '../src/games/group-sets.ts';
import { createGroups, hasOneAnswer } from '../src/games/groups.ts';
import { createQueens, solveQueens } from '../src/games/queens.ts';
import { createSuns, isSunsSolved, solveSuns } from '../src/games/suns.ts';
import { createPath, isPathSolved } from '../src/games/path.ts';
import { MIMIC_CARDS, WHO_CARDS } from '../src/games/act-cards.ts';
import { TABOO_CARDS } from '../src/games/taboo-cards.ts';
import { handTotal } from '../src/games/blackjack.ts';
import { BLUFF_QUESTIONS } from '../src/games/bluff-questions.ts';
import { placeShips } from '../src/games/fleet.ts';
import { auctionWinner, clueFor } from '../src/games/auction.ts';
import { landing, lineAt } from '../src/games/four.ts';
import type { Game, GameContext } from '../src/games/game.ts';
import {
  START,
  describe as describeChess,
  legalMoves,
  movePiece,
  type ChessPosition,
} from '../src/games/chess.ts';
import { CHECKERS_START, checkersMoves, moveChecker } from '../src/games/checkers.ts';
import { REVERSI_START, describe as describeReversi, flips } from '../src/games/reversi.ts';
import { encode } from '../src/games/table.ts';
import { GolfGame, roll } from '../src/games/golf.ts';
import { COURSES, flipped } from '../src/games/golf-courses.ts';
import { TrucoGame, handWinner, manilhaOf, strengthOf } from '../src/games/truco.ts';
import { PresidentGame } from '../src/games/president.ts';
import { YachtGame, worthOf } from '../src/games/yacht.ts';
import { LiarGame, isHigher, countFace } from '../src/games/liar.ts';
import { SticksGame } from '../src/games/sticks.ts';
import { DonkeyGame } from '../src/games/donkey.ts';
import { BingoGame } from '../src/games/bingo.ts';
import { HangmanGame } from '../src/games/hangman.ts';
import { MILLS, MillGame, NEAR, removable } from '../src/games/mill.ts';
import { DartsGame, scoreOf } from '../src/games/darts.ts';
import { LudoGame, cellOf, seatsFor } from '../src/games/ludo.ts';
import { MancalaGame, sow } from '../src/games/mancala.ts';
import { PenaltyGame, outcomeOf } from '../src/games/penalty.ts';
import { PokerGame, categoryOf, handScore, sharePot } from '../src/games/poker.ts';
import { UltimateGame, place } from '../src/games/ultimate.ts';
import { buildMaze } from '../src/games/maze.ts';
import { raceMoves } from '../src/games/race.ts';
import { buildIsland, candidates } from '../src/games/treasure.ts';
import { beats } from '../src/games/rps.ts';
import { DRAW_WORDS } from '../src/games/draw-words.ts';
import { QUESTIONS } from '../src/games/guess-questions.ts';
import { WORD_SETS } from '../src/games/impostor-words.ts';
import { LIKELY_PROMPTS } from '../src/games/likely-prompts.ts';
import { QUIZ_QUESTIONS } from '../src/games/quiz-questions.ts';
import { RATHER_PAIRS } from '../src/games/rather-pairs.ts';
import { SECRET_WORDS } from '../src/games/secret-words.ts';
import { Tally } from '../src/games/tally.ts';
import { FACTS } from '../src/games/truth-facts.ts';
import { isWord } from '../src/games/word-lists.ts';
import { markWord } from '../src/games/word.ts';
import { Hub } from '../src/hub.ts';
import { TIMES, type Peer } from '../src/room.ts';

class FakePeer implements Peer {
  code = '';
  token = '';
  room!: RoomView;
  closed: CloseReason | null = null;
  readonly log: ServerMessage[] = [];
  private readonly hub: Hub;
  private readonly ip: string;
  constructor(hub: Hub, ip = '10.0.0.1') {
    this.hub = hub;
    this.ip = ip;
  }
  send(message: ServerMessage): void {
    this.log.push(message);
    if (message.type === 'welcome') ({ code: this.code, token: this.token } = message);
    if (message.type === 'state') this.room = message.room;
  }
  close(reason: CloseReason): void {
    this.closed = reason;
    this.hub.disconnect(this);
  }
  say(message: ClientMessage): ErrorCode | null {
    return this.hub.handle(this, this.ip, message);
  }
  drop(): void {
    this.hub.disconnect(this);
  }
}

let hub: Hub;
let screen: FakePeer;

const join = (name: string) => {
  const peer = new FakePeer(hub);
  assert.equal(peer.say({ type: 'player.join', code: screen.code, name, avatar: 'fox' }), null);
  return peer;
};
const play = (gameId: GameId, players: FakePeer[]) => {
  for (const player of players) player.say({ type: 'vote', choice: gameId });
  for (const player of players) player.say({ type: 'ready', ready: true });
  // O guia aparece antes de cada jogo e espera todos de novo.
  assert.equal(screen.room.phase, 'guide');
  for (const player of players) player.say({ type: 'ready', ready: true });
  assert.equal(screen.room.phase, 'playing');
};

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  hub = new Hub();
  screen = new FakePeer(hub);
  assert.equal(screen.say({ type: 'screen.create' }), null);
});
afterEach(() => {
  hub.closeAll('server_restart');
  mock.timers.reset();
});

test('the first player becomes host and names are unique', () => {
  const ana = join('Ana');
  assert.equal(ana.room.players[0]?.host, true);
  const other = new FakePeer(hub);
  assert.equal(
    other.say({ type: 'player.join', code: screen.code, name: 'ANA', avatar: 'fox' }),
    'name_taken',
  );
});

test('room, screen and per-IP limits', () => {
  for (let index = 0; index < LIMITS.playersPerRoom; index++) join(`P${index}`);
  // Depois das vagas, a plateia. Só então a sala está cheia.
  for (let index = 0; index < LIMITS.audiencePerRoom; index++) join(`A${index}`);
  assert.equal(screen.room.players.length, LIMITS.playersPerRoom);
  assert.equal(screen.room.audience.length, LIMITS.audiencePerRoom);
  const extra = new FakePeer(hub);
  assert.equal(
    extra.say({ type: 'player.join', code: screen.code, name: 'X', avatar: 'fox' }),
    'room_full',
  );
  for (let index = 1; index < LIMITS.screensPerRoom; index++) {
    assert.equal(new FakePeer(hub).say({ type: 'screen.join', code: screen.code }), null);
  }
  assert.equal(new FakePeer(hub).say({ type: 'screen.join', code: screen.code }), 'screens_full');
  for (let index = 1; index < LIMITS.roomsPerIp; index++)
    assert.equal(new FakePeer(hub).say({ type: 'screen.create' }), null);
  assert.equal(new FakePeer(hub).say({ type: 'screen.create' }), 'too_many_rooms');
});

test('the server stops at the room limit and frees expired rooms', () => {
  for (let index = 1; index < LIMITS.rooms; index++)
    assert.equal(new FakePeer(hub, `ip${index}`).say({ type: 'screen.create' }), null);
  assert.equal(new FakePeer(hub, 'late').say({ type: 'screen.create' }), 'server_full');
  mock.timers.tick(TIMES.empty);
  assert.equal(hub.roomCount, 0);
  assert.equal(screen.closed, 'room_expired');
});

test('a dropped player keeps the seat, and the host role moves on', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  ana.drop();
  mock.timers.tick(TIMES.host);
  assert.equal(bia.room.players.find((player) => player.host)?.name, 'Bia');
  const back = new FakePeer(hub);
  assert.equal(back.say({ type: 'player.resume', code: screen.code, token: ana.token }), null);
  assert.equal(back.room.players.length, 2);
  back.drop();
  mock.timers.tick(TIMES.seat);
  assert.equal(bia.room.players.length, 1);
  assert.equal(
    new FakePeer(hub).say({ type: 'player.resume', code: screen.code, token: ana.token }),
    'session_expired',
  );
});

test('only the host kicks, and the host vote breaks ties', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  bia.say({ type: 'host.kick', playerId: ana.room.you! });
  assert.equal(ana.closed, null);
  bia.say({ type: 'vote', choice: 'guess' });
  ana.say({ type: 'vote', choice: 'reflex' });
  assert.equal(screen.room.leadingVote, 'reflex');
  ana.say({ type: 'host.kick', playerId: bia.room.you! });
  assert.equal(bia.closed, 'kicked');
  assert.equal(screen.room.players.length, 1);
});

test('only the host changes the language, never during a game', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  assert.equal(screen.room.language, 'pt');
  bia.say({ type: 'host.language', language: 'es' });
  assert.equal(screen.room.language, 'pt');
  ana.say({ type: 'host.language', language: 'en' });
  assert.deepEqual([screen.room.language, bia.room.language], ['en', 'en']);
  play('truth', [ana, bia]);
  assert.deepEqual(gameOf(screen, 'choice').options, ['True', 'False']);
  ana.say({ type: 'host.language', language: 'pt' });
  assert.equal(screen.room.language, 'en');
  const spanish = new FakePeer(hub);
  spanish.say({ type: 'screen.create', language: 'es' });
  assert.equal(spanish.room.language, 'es');
});

test('the owner controls the panel animations, and the panel tells when it turned them off', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  assert.deepEqual([ana.room.settings.effects, ana.room.lightReason], ['auto', null]);
  assert.equal(screen.say({ type: 'screen.light', reason: 'slow' }), null);
  assert.equal(ana.room.lightReason, 'slow');
  assert.equal(bia.say({ type: 'screen.light', reason: null }), 'invalid_message');
  bia.say({ type: 'host.effects', choice: 'full' });
  assert.equal(ana.room.settings.effects, 'auto');
  // Vale também no meio de um jogo: é quando o painel trava.
  play('truth', [ana, bia]);
  ana.say({ type: 'host.effects', choice: 'full' });
  assert.equal(screen.room.settings.effects, 'full');
  screen.drop();
  assert.equal(ana.room.lightReason, null);
  const next = new FakePeer(hub);
  next.say({ type: 'screen.create', effects: 'light' });
  assert.equal(next.room.settings.effects, 'light');
});

test('a game that needs more players cannot start', () => {
  const ana = join('Ana');
  ana.say({ type: 'vote', choice: 'impostor' });
  ana.say({ type: 'ready', ready: true });
  assert.equal(screen.room.phase, 'lobby');
});

test('guess: solo game runs to the end and scores', () => {
  const ana = join('Ana');
  play('guess', [ana]);
  for (let round = 1; round <= 5; round++) {
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.round, round);
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.result, null);
    ana.say({ type: 'game.action', action: { type: 'guess', value: 100 } });
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.phase, 'reveal');
    mock.timers.tick(9_000);
  }
  assert.equal(ana.room.phase, 'results');
  assert.equal(ana.room.players[0]?.score, ana.room.results?.scores[0]?.points);
  mock.timers.tick(TIMES.results);
  assert.equal(ana.room.phase, 'lobby');
});

test('the reveal is skipped by everybody or by the host, and only then', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('guess', [ana, bia]);
  const round = () => gameOf(screen, 'guess').round;
  const phase = () => gameOf(screen, 'guess').phase;
  const answer = () => {
    for (const player of [ana, bia])
      player.say({ type: 'game.action', action: { type: 'guess', value: 100 } });
    assert.equal(phase(), 'reveal');
  };
  // Enquanto respondem, nada pula a vez de ninguém.
  ana.say({ type: 'host.start' });
  for (const player of [ana, bia]) player.say({ type: 'ready', ready: true });
  assert.deepEqual([round(), phase()], [1, 'answering']);
  assert.ok(screen.room.players.every((player) => !player.ready));
  answer();
  bia.say({ type: 'host.start' });
  bia.say({ type: 'ready', ready: true });
  assert.deepEqual([round(), phase()], [1, 'reveal']);
  ana.say({ type: 'ready', ready: true });
  assert.deepEqual([round(), phase()], [2, 'answering']);
  assert.ok(screen.room.players.every((player) => !player.ready));
  answer();
  ana.say({ type: 'host.start' });
  assert.deepEqual([round(), phase()], [3, 'answering']);
  // O tempo acaba com um toque só: ele não vale para a próxima revelação.
  answer();
  bia.say({ type: 'ready', ready: true });
  mock.timers.tick(9_000);
  answer();
  ana.say({ type: 'ready', ready: true });
  assert.deepEqual([round(), phase()], [4, 'reveal']);
  // Quem cai deixa de travar os outros.
  bia.drop();
  assert.deepEqual([round(), phase()], [5, 'answering']);
  ana.say({ type: 'game.action', action: { type: 'guess', value: 100 } });
  ana.say({ type: 'host.start' });
  assert.equal(screen.room.phase, 'results');
  assert.ok(screen.room.players.every((player) => !player.ready));
});

test('guess: other guesses stay hidden until the reveal', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('guess', [ana, bia]);
  ana.say({ type: 'game.action', action: { type: 'guess', value: 424242 } });
  assert.ok(!JSON.stringify([bia.room, screen.room]).includes('424242'));
  bia.say({ type: 'game.action', action: { type: 'guess', value: 1 } });
  assert.ok(JSON.stringify(screen.room).includes('424242'));
});

test('reflex: early taps score nothing and the wait time is not revealed', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('reflex', [ana, bia]);
  assert.equal(ana.room.game?.remainingMs, null);
  ana.say({ type: 'game.action', action: { type: 'tap', round: 1, reactionMs: 200 } });
  mock.timers.tick(6_000);
  bia.say({ type: 'game.action', action: { type: 'tap', round: 1, reactionMs: 250 } });
  const game = screen.room.game;
  assert.ok(game?.id === 'reflex' && game.result);
  assert.deepEqual(
    game.result.map((entry) => [entry.falseStart, entry.points]),
    [
      [false, 105],
      [true, 0],
    ],
  );
});

const impostorGame = (peer: FakePeer) => peer.room.game as ImpostorView;

test('impostor: the word never reaches the panel or the impostor before the end', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('impostor', players);
  const crew = players.filter((player) => !impostorGame(player).secret?.impostor);
  const impostor = players.find((player) => impostorGame(player).secret?.impostor)!;
  assert.equal(crew.length, 2);
  const word = impostorGame(crew[0]!).secret!.word!;
  const late = join('Tarde');
  assert.equal(impostorGame(late).secret, null);

  for (const player of players) player.say({ type: 'game.action', action: { type: 'seen' } });
  while (impostorGame(screen).phase === 'clues') {
    const current = players.find((player) => player.room.you === impostorGame(screen).turn)!;
    if (current !== impostor) {
      assert.equal(
        current.say({
          type: 'game.action',
          action: { type: 'clue', text: `é ${word.toUpperCase()}` },
        }),
        'clue_reveals_word',
      );
    }
    current.say({ type: 'game.action', action: { type: 'clue', text: 'dica' } });
  }
  for (const player of players) player.say({ type: 'game.action', action: { type: 'seen' } });
  for (const player of crew)
    player.say({ type: 'game.action', action: { type: 'accuse', playerId: impostor.room.you! } });
  impostor.say({ type: 'game.action', action: { type: 'accuse', playerId: crew[0]!.room.you! } });
  assert.equal(impostorGame(screen).phase, 'lastChance');
  assert.equal(impostorGame(screen).options, null);
  assert.ok(impostorGame(impostor).options?.includes(word));
  assert.ok(!JSON.stringify([...screen.log, ...late.log]).includes(word));

  impostor.say({
    type: 'game.action',
    action: {
      type: 'word',
      word: impostorGame(impostor).options!.find((option) => option !== word)!,
    },
  });
  const result = impostorGame(screen).result!;
  assert.equal(result.caught, true);
  assert.deepEqual(
    result.entries.map((entry) => entry.points),
    // Os dois votaram certo: quem votou antes ganha mais.
    [200, 183, 0],
  );
});

test('impostor: saying the word as a clue wins on the spot', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('impostor', players);
  const impostor = players.find((player) => impostorGame(player).secret?.impostor)!;
  const word = players.map((player) => impostorGame(player).secret!.word).find(Boolean)!;
  for (const player of players) act(player, { type: 'seen' });
  while (impostorGame(screen).phase === 'clues') {
    const current = players.find((player) => player.room.you === impostorGame(screen).turn)!;
    act(current, { type: 'clue', text: current === impostor ? `é ${word.toUpperCase()}!` : 'oi' });
  }
  const result = impostorGame(screen).result!;
  assert.deepEqual([result.caught, result.guessedWord], [false, true]);
  assert.deepEqual(result.entries[0], { playerId: impostor.room.you, points: 200 });
});

test('the host plays the same game again and tunes its rules', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  bia.say({ type: 'host.rule', gameId: 'math', key: 'rounds', value: 3 });
  assert.deepEqual(screen.room.settings.rules, {});
  ana.say({ type: 'host.rule', gameId: 'math', key: 'rounds', value: 3 });
  ana.say({ type: 'host.rule', gameId: 'math', key: 'seconds', value: 20 });
  ana.say({ type: 'host.rule', gameId: 'math', key: 'seconds', value: 9_999 });
  ana.say({ type: 'host.option', key: 'speedBonus', value: false });
  play('math', [ana, bia]);
  assert.equal(gameOf(screen, 'choice').remainingMs, 20_000);
  for (let round = 1; round <= 3; round++) {
    assert.equal(screen.room.match?.rounds.length, round - 1);
    for (const player of [ana, bia]) act(player, { type: 'choose', round, option: 0 });
    const { entries } = gameOf(screen, 'choice').result!;
    assert.equal(entries[0]!.points, entries[1]!.points);
    mock.timers.tick(4_000);
  }
  assert.equal(screen.room.results?.durationMs, 12_000);
  assert.equal(screen.room.results?.rounds.length, 3);
  bia.say({ type: 'host.replay' });
  assert.equal(screen.room.phase, 'results');
  ana.say({ type: 'host.replay' });
  assert.equal(gameOf(screen, 'choice').gameId, 'math');
  assert.equal(screen.room.match?.elapsedMs, 0);
  assert.equal(screen.room.elapsedMs, 12_000);
});

test('scores restart when the group changes and come back with the same group', () => {
  const ana = join('Ana');
  const finish = (players: FakePeer[]) => {
    play('reflex', players);
    for (let round = 1; round <= 5; round++) {
      mock.timers.tick(6_000);
      for (const player of players) act(player, { type: 'tap', round, reactionMs: 200 });
      mock.timers.tick(5_000);
    }
    ana.say({ type: 'host.lobby' });
  };
  const scores = () => screen.room.players.map((player) => player.score);
  finish([ana]);
  assert.deepEqual(scores(), [450]);
  const bia = join('Bia');
  assert.deepEqual(scores(), [0, 0]);
  assert.deepEqual(
    screen.room.savedBoards.map((board) => board.map(({ name, points }) => [name, points])),
    [[['Ana', 450]]],
  );
  finish([ana, bia]);
  assert.deepEqual(scores(), [575, 575]);
  bia.say({ type: 'player.leave' });
  assert.deepEqual(scores(), [450]);
  join('bia');
  assert.deepEqual(scores(), [575, 575]);
  assert.equal(screen.room.history.length, 2);
  ana.say({ type: 'host.clearScores' });
  assert.deepEqual(scores(), [0, 0]);
});

test('the guide starts the game by itself and can be turned off', () => {
  const ana = join('Ana');
  ana.say({ type: 'vote', choice: 'reflex' });
  ana.say({ type: 'host.start' });
  assert.equal(screen.room.phase, 'guide');
  assert.equal(screen.room.guideMs, TIMES.guide);
  mock.timers.tick(TIMES.guide);
  assert.equal(screen.room.phase, 'playing');
  ana.say({ type: 'host.lobby' });
  ana.say({ type: 'host.option', key: 'guide', value: false });
  ana.say({ type: 'vote', choice: 'reflex' });
  ana.say({ type: 'host.start' });
  assert.equal(screen.room.phase, 'playing');
});

test('questions do not repeat in a room until the bank runs out', () => {
  const ana = join('Ana');
  const seen = new Set<string>();
  const matches = Math.floor(QUESTIONS.length / 5);
  for (let match = 0; match < matches; match++) {
    play('guess', [ana]);
    for (let round = 0; round < 5; round++) {
      seen.add(gameOf(ana, 'guess').question);
      act(ana, { type: 'guess', value: 1 });
      mock.timers.tick(9_000);
    }
    ana.say({ type: 'host.lobby' });
  }
  assert.equal(seen.size, matches * 5);
});

test('impostor: a dropped player does not stall the game', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('impostor', players);
  players[2]!.drop();
  for (const player of players.slice(0, 2))
    player.say({ type: 'game.action', action: { type: 'seen' } });
  assert.equal(impostorGame(screen).phase, 'clues');
  mock.timers.tick(35_000);
  mock.timers.tick(35_000);
  assert.equal(impostorGame(screen).phase, 'discussion');
});

const act = (peer: FakePeer, action: GameAction) => peer.say({ type: 'game.action', action });
/** Blefe e Frase Premiada dividem a mesma visão, com dois `id`. */
type ViewOf<Id, View = GameView> = View extends { id: infer Ids }
  ? Id extends Ids
    ? View
    : never
  : never;
const gameOf = <Id extends GameView['id']>(peer: FakePeer, id: Id) => {
  const game = peer.room.game;
  assert.equal(game?.id, id);
  return game as ViewOf<Id>;
};

test('guess: among equal answers, the first one sent earns more', () => {
  const [ana, bia, caio] = [join('Ana'), join('Bia'), join('Caio')];
  play('guess', [ana, bia, caio]);
  mock.timers.tick(1_000);
  act(caio, { type: 'guess', value: 7 });
  mock.timers.tick(500);
  act(ana, { type: 'guess', value: 7 });
  act(bia, { type: 'guess', value: 7 });
  const { entries } = gameOf(screen, 'guess').result!;
  assert.deepEqual(
    entries.map((entry) => [entry.playerId, entry.timeMs]),
    [
      [caio.room.you, 1_000],
      [ana.room.you, 1_500],
      [bia.room.you, 1_500],
    ],
  );
  assert.ok(entries[0]!.points > entries[1]!.points && entries[1]!.points > entries[2]!.points);
});

test('choice games: right answers score by arrival and stay hidden until the reveal', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('math', [ana, bia]);
  const { prompt, options, round } = gameOf(screen, 'choice');
  const [a, sign, b] = prompt.split(' ') as [string, string, string];
  const answer = sign === '+' ? +a + +b : sign === '−' ? +a - +b : +a * +b;
  const option = options.indexOf(String(answer));
  assert.equal(new Set(options).size, 4);
  act(bia, { type: 'choose', round, option });
  assert.equal(gameOf(ana, 'choice').result, null);
  assert.equal(gameOf(ana, 'choice').yourChoice, null);
  // Dá para trocar a resposta enquanto alguém ainda pensa. Quem troca vai para o fim da fila.
  const other = (option + 1) % 4;
  act(bia, { type: 'choose', round, option: other });
  assert.equal(gameOf(bia, 'choice').yourChoice, other);
  act(bia, { type: 'choose', round, option });
  act(ana, { type: 'choose', round, option });
  assert.deepEqual(
    gameOf(screen, 'choice').result!.entries.map((entry) => [entry.playerId, entry.points]),
    [
      [bia.room.you, 150],
      [ana.room.you, 125],
    ],
  );
  assert.ok(gameOf(screen, 'choice').result!.entries.every(({ streak }) => streak === 1));
});

test('every game that allows it runs solo to the end without any input', () => {
  const ana = join('Ana');
  for (const { id, minPlayers } of GAMES) {
    if (minPlayers > 1) continue;
    play(id, [ana]);
    for (let step = 0; ana.room.phase === 'playing'; step++) {
      assert.ok(step < 3_000, `${id} never ends`);
      mock.timers.tick(1_000);
    }
    assert.equal(ana.room.results?.gameId, id);
    mock.timers.tick(TIMES.results);
  }
});

test('likely: whoever voted with the majority scores, with no speed bonus', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('likely', players);
  players.forEach((player, index) => act(player, { type: 'choose', round: 1, option: index && 1 }));
  assert.deepEqual(
    gameOf(screen, 'choice').result!.entries.map((entry) => entry.points),
    [100, 100, 0],
  );
});

test('last card: hands are private and only legal plays on your turn count', () => {
  const players = [join('Ana'), join('Bia')];
  play('lastcard', players);
  assert.deepEqual(gameOf(screen, 'lastcard').hand, []);
  for (let step = 0; step < 2_000 && gameOf(screen, 'lastcard').phase === 'playing'; step++) {
    const { turn, seats } = gameOf(screen, 'lastcard');
    const current = players.find((player) => player.room.you === turn)!;
    const other = players.find((player) => player !== current)!;
    const waiting = gameOf(other, 'lastcard');
    assert.ok(!waiting.canDraw && waiting.hand.every((card) => !card.playable));
    act(other, { type: 'card.play', cardId: waiting.hand[0]!.id, color: 0 });
    assert.deepEqual(gameOf(screen, 'lastcard').seats, seats);
    const game = gameOf(current, 'lastcard');
    const illegal = game.hand.find((card) => !card.playable);
    if (illegal) act(current, { type: 'card.play', cardId: illegal.id, color: 0 });
    assert.deepEqual(gameOf(screen, 'lastcard').seats, seats);
    const card = game.hand.find((item) => item.playable);
    if (card) act(current, { type: 'card.play', cardId: card.id, color: 0 });
    else act(current, { type: game.canDraw ? 'card.draw' : 'card.pass' });
  }
  const { winnerId, seats } = gameOf(screen, 'lastcard');
  assert.equal(seats.find((seat) => seat.playerId === winnerId)?.cards, 0);
});

test('last card: a dropped player loses the turn right away', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('lastcard', players);
  const gone = players.find((player) => player.room.you === gameOf(screen, 'lastcard').turn)!;
  gone.drop();
  assert.notEqual(gameOf(screen, 'lastcard').turn, gone.room.you);
});

test('blackjack: aces adapt and the second dealer card is hidden', () => {
  const card = (rank: number) => ({ suit: 0, rank });
  assert.equal(handTotal([card(14), card(13)]), 21);
  assert.equal(handTotal([card(14), card(14), card(9)]), 21);
  assert.equal(handTotal([card(10), card(9), card(5)]), 24);
  const ana = join('Ana');
  play('blackjack', [ana]);
  if (gameOf(ana, 'blackjack').phase === 'playing') {
    assert.equal(gameOf(ana, 'blackjack').dealer.length, 1);
    act(ana, { type: 'stand' });
  }
  assert.equal(gameOf(ana, 'blackjack').phase, 'reveal');
  assert.ok(gameOf(ana, 'blackjack').dealerTotal >= 17);
});

test('sequence: hidden while repeating, and a mistake eliminates', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('sequence', [ana, bia]);
  const values = gameOf(ana, 'sequence').sequence!;
  mock.timers.tick(10_000);
  assert.equal(gameOf(ana, 'sequence').sequence, null);
  // O avanço diz só quantas, e um número de outra rodada não conta.
  act(ana, { type: 'choose', round: 1, option: 2 });
  act(bia, { type: 'choose', round: 2, option: 1 });
  assert.deepEqual(gameOf(screen, 'sequence').counts, [2, 0]);
  assert.deepEqual(gameOf(bia, 'sequence').done, []);
  act(bia, { type: 'sequence', values: [] });
  act(ana, { type: 'sequence', values });
  assert.deepEqual(gameOf(screen, 'sequence').alive, [ana.room.you]);
});

test('word: accepts inflected words, each in its own language', () => {
  for (const word of ['CASAS', 'COMEU', 'VOCES']) assert.ok(isWord('pt', word), word);
  for (const word of ['WALKS', 'TAKEN', 'HAPPY']) assert.ok(isWord('en', word), word);
  for (const word of ['LIBRO', 'HABLO', 'CHILE']) assert.ok(isWord('es', word), word);
  for (const language of LANGUAGES)
    for (const word of ['ABCDE', 'QWERT', 'XZXZX', 'AAAAA'])
      assert.ok(!isWord(language, word), word);
  assert.ok(!isWord('en', 'LIVRO'));
});

test('word: marks repeated letters once and keeps the tries private', () => {
  assert.deepEqual(markWord('SALSA', 'CASAS'), [1, 2, 0, 1, 1]);
  assert.deepEqual(markWord('OOOOO', 'BOLSA'), [0, 2, 0, 0, 0]);
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('word', [ana, bia]);
  assert.equal(act(ana, { type: 'word', word: 'xícar' }), 'unknown_word');
  act(ana, { type: 'word', word: 'abc' });
  assert.deepEqual(gameOf(ana, 'word').yourTries, []);
  assert.equal(act(ana, { type: 'word', word: 'fácil' }), null);
  assert.deepEqual(gameOf(ana, 'word').yourTries, ['FACIL']);
  assert.ok(!JSON.stringify([bia.room, screen.room]).includes('FACIL'));
});

test('question banks have no duplicates and secret words have the right length', () => {
  for (const language of LANGUAGES) {
    const quiz = QUIZ_QUESTIONS.map((question) => question[language]);
    const texts = [
      ...QUESTIONS.map(({ text }) => text[language][0]),
      ...quiz.map(([text]) => text),
      ...FACTS.map(({ text }) => text[language]),
      ...LIKELY_PROMPTS.map((prompt) => prompt[language]),
      ...RATHER_PAIRS.map((pair) => pair[language].join()),
      ...BLUFF_QUESTIONS.map((question) => question[language][0]),
      // Uma palavra em duas categorias deixaria o Intruso sem resposta certa.
      ...WORD_SETS[language].flatMap(({ words }) => words),
      ...SECRET_WORDS[language],
    ];
    for (const question of BLUFF_QUESTIONS)
      for (const answer of question[language].slice(1))
        assert.ok(answer.length <= LIMITS.lieLength, answer);
    assert.equal(new Set(texts).size, texts.length);
    for (const [text, ...options] of quiz) assert.equal(new Set(options).size, 4, text);
    for (const word of SECRET_WORDS[language]) {
      assert.match(word, /^[A-Z]{5}$/);
      assert.ok(isWord(language, word), word);
    }
  }
});

test('bluff: lies stay hidden, nobody votes for their own, and fooling others scores', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  const [ana, bia, caio] = players as [FakePeer, FakePeer, FakePeer];
  play('bluff', players);
  const { prompt } = gameOf(ana, 'bluff');
  const truth = BLUFF_QUESTIONS.find((question) => question.pt[0] === prompt)!.pt[1];
  assert.equal(act(ana, { type: 'lie', text: `${truth}!` }), 'lie_is_truth');
  act(ana, { type: 'lie', text: 'um pastel' });
  assert.ok(!JSON.stringify([bia.room, screen.room]).includes('PASTEL'));
  assert.ok(!JSON.stringify([ana.room, screen.room]).includes(truth.toUpperCase()));
  act(bia, { type: 'lie', text: 'Um Pastel' });
  act(caio, { type: 'lie', text: 'uma bota' });
  // Duas mentiras iguais, uma diferente, a verdade e uma do banco.
  const { options, yourOption } = gameOf(ana, 'bluff');
  assert.equal(options.length, 4);
  assert.equal(yourOption, options.indexOf('UM PASTEL'));
  const choose = (player: FakePeer, text: string) =>
    act(player, { type: 'choose', round: 1, option: options.indexOf(text) });
  choose(ana, 'UM PASTEL');
  assert.equal(gameOf(ana, 'bluff').yourChoice, null);
  choose(ana, 'UMA BOTA');
  choose(bia, truth.toLocaleUpperCase('pt-BR'));
  choose(caio, 'UM PASTEL');
  const { result } = gameOf(screen, 'bluff');
  const points = (player: FakePeer) =>
    result!.entries.find((entry) => entry.playerId === player.room.you)!.points;
  assert.deepEqual([points(ana), points(bia), points(caio)], [50, 200, 50]);
});

test('tales: hands stay private, the clue pays only when some find the card, and fooling scores', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('tales', players);
  const view = (peer: FakePeer) => gameOf(peer, 'tales');
  const teller = players.find((peer) => peer.room.you === view(screen).tellerId)!;
  const [one, two] = players.filter((peer) => peer !== teller) as [FakePeer, FakePeer];
  const pick = (peer: FakePeer, index: number, clue?: string) => {
    const card = view(peer).hand[index]!;
    act(peer, { type: 'tale', round: view(peer).round, card, clue });
    return card;
  };
  const points = (peer: FakePeer) =>
    view(screen).result!.entries.find((entry) => entry.playerId === peer.room.you)!.points;

  assert.deepEqual(view(screen).hand, []);
  assert.equal(view(teller).hand.length, 5);
  assert.equal(view(teller).ideas.length, 3);
  assert.equal(view(one).ideas.length, 0);
  assert.equal(new Set(players.flatMap((peer) => view(peer).hand)).size, 15);
  // Sem pista, ou com a carta de outra pessoa, nada acontece.
  pick(teller, 0);
  act(teller, { type: 'tale', round: 1, card: view(one).hand[0]!, clue: 'Fuga' });
  assert.equal(view(screen).phase, 'clue');

  const told = pick(teller, 0, 'Fuga');
  assert.equal(view(screen).clue, 'Fuga');
  assert.deepEqual(
    [view(screen).table, view(one).yourCard, view(screen).yourCard],
    [[], null, null],
  );
  const lure = pick(one, 1);
  assert.equal(view(two).phase, 'picking');
  pick(two, 2);

  const { table } = view(screen);
  assert.equal(table.length, 5);
  assert.equal(view(screen).result, null);
  const vote = (peer: FakePeer, card: number) =>
    act(peer, { type: 'choose', round: view(peer).round, option: view(peer).table.indexOf(card) });
  vote(one, lure);
  vote(teller, lure);
  assert.deepEqual(view(screen).done, []);
  vote(one, told);
  vote(two, lure);
  assert.equal(view(screen).phase, 'reveal');
  assert.equal(view(screen).result!.verdict, 'some');
  assert.equal(points(teller), 100);
  assert.ok(points(one) > 130);
  assert.equal(points(two), 0);

  // Todos acham: a pista foi fácil demais.
  mock.timers.tick(16_000);
  assert.equal(view(screen).round, 2);
  assert.ok(players.every((peer) => view(peer).hand.length === 5));
  const next = players.find((peer) => peer.room.you === view(screen).tellerId)!;
  const others = players.filter((peer) => peer !== next);
  const obvious = pick(next, 0, 'Lua');
  for (const peer of others) pick(peer, 0);
  for (const peer of others) vote(peer, obvious);
  assert.equal(view(screen).result!.verdict, 'all');
  assert.deepEqual([next, ...others].map(points), [0, 50, 50]);

  // Quem some não trava: a carta e a pista são sorteadas.
  mock.timers.tick(16_000);
  mock.timers.tick(60_000);
  assert.ok(view(screen).clue);
  mock.timers.tick(60_000);
  assert.equal(view(screen).table.length, 5);
  mock.timers.tick(60_000);
  assert.equal(view(screen).result!.verdict, 'none');
});

test('draw: only the artist sees the word, strokes go to the screens and right guesses pay both', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('draw', players);
  const view = (peer: FakePeer) => gameOf(peer, 'draw');
  const { artistId } = view(screen);
  const artist = players.find((player) => player.room.you === artistId)!;
  const [first, second] = players.filter((player) => player !== artist) as [FakePeer, FakePeer];
  // Antes de desenhar, a pessoa escolhe entre três palavras, e pode trocar as três.
  assert.equal(view(artist).phase, 'choosing');
  assert.equal(view(artist).choices.length, 3);
  assert.deepEqual([view(screen).choices, view(first).choices], [[], []]);
  const offered = view(artist).choices;
  act(first, { type: 'choose', round: 1, option: 0 });
  act(artist, { type: 'choose', round: 1, option: 3 });
  assert.ok(view(artist).choices.every((word) => !offered.includes(word)));
  act(artist, { type: 'choose', round: 1, option: 3 });
  assert.equal(view(screen).skips, 0);
  const last = view(artist).choices;
  act(artist, { type: 'choose', round: 1, option: 3 });
  assert.deepEqual(view(artist).choices, last);
  act(artist, { type: 'choose', round: 1, option: 1 });
  const word = view(artist).word!;
  assert.equal(word, last[1]);
  assert.ok(DRAW_WORDS.some((names) => names.pt[0] === word));
  assert.deepEqual([view(screen).word, view(first).word], [null, null]);
  assert.equal(view(screen).blanks.length, word.length);
  // O traço vai só para as telas, sem reenviar a sala inteira.
  const before = [screen, first].map((peer) => peer.log.length);
  const stroke = { color: 1, wide: false, points: [10, 10, 20, 20] };
  act(artist, { type: 'stroke', round: 1, isNew: true, stroke });
  act(artist, { type: 'stroke', round: 1, isNew: false, stroke: { ...stroke, points: [30, 30] } });
  act(first, { type: 'stroke', round: 1, isNew: true, stroke });
  assert.deepEqual(
    screen.log.slice(before[0]).filter((message) => message.type === 'stroke').length,
    2,
  );
  assert.ok(!first.log.slice(before[1]).some((message) => message.type === 'stroke'));
  // Quem desenha não adivinha. O erro aparece para todos, o acerto não mostra a palavra.
  act(artist, { type: 'word', word });
  act(first, { type: 'word', word: 'xilofone' });
  assert.deepEqual(view(screen).strokes, [{ ...stroke, points: [10, 10, 20, 20, 30, 30] }]);
  assert.deepEqual(view(first).strokes, []);
  assert.deepEqual(view(screen).misses, [
    { playerId: first.room.you, text: 'xilofone', isClose: false },
  ]);
  assert.deepEqual(view(screen).solved, []);
  mock.timers.tick(1_000);
  act(first, { type: 'word', word: ` ${word.toUpperCase()}!` });
  assert.deepEqual(view(second).solved, [first.room.you]);
  assert.deepEqual([view(first).word, view(second).word], [word, null]);
  act(artist, { type: 'stroke.undo' });
  assert.deepEqual(view(screen).strokes, []);
  mock.timers.tick(view(screen).remainingMs!);
  assert.equal(view(screen).phase, 'reveal');
  assert.equal(view(screen).word, word);
  const points = (player: FakePeer) =>
    view(screen).entries!.find((entry) => entry.playerId === player.room.you)!.points;
  assert.equal(points(artist), 75);
  assert.ok(points(first) >= 100);
  assert.equal(points(second), 0);
  // A próxima rodada troca de artista e começa com o papel limpo.
  mock.timers.tick(view(screen).remainingMs!);
  assert.notEqual(view(screen).artistId, artistId);
  assert.deepEqual([view(screen).round, view(screen).strokes.length], [2, 0]);
  // A palavra que já saiu continua à vista.
  assert.deepEqual(view(second).past, [{ playerId: artistId, word, solved: 1, guessers: 2 }]);
  // Sem escolha no tempo, vale a primeira.
  const next = players.find((player) => player.room.you === view(screen).artistId)!;
  const [fallback] = view(next).choices;
  mock.timers.tick(view(screen).remainingMs!);
  assert.deepEqual([view(next).phase, view(next).word], ['drawing', fallback]);
});

test('draw: a close guess stays between the guesser and who knows the word, and letters show up', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('draw', players);
  const view = (peer: FakePeer) => gameOf(peer, 'draw');
  const artist = players.find((player) => player.room.you === view(screen).artistId)!;
  const [first, second] = players.filter((player) => player !== artist) as [FakePeer, FakePeer];
  const letters = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').length;
  while (letters(view(artist).choices[0]!) < 5 && view(artist).skips)
    act(artist, { type: 'choose', round: 1, option: 3 });
  const longest = [...view(artist).choices].sort((a, b) => letters(b) - letters(a))[0]!;
  act(artist, { type: 'choose', round: 1, option: view(artist).choices.indexOf(longest) });
  const word = view(artist).word!;
  assert.ok(letters(word) >= 4);
  const close = `${word}x`;
  act(first, { type: 'word', word: close });
  const texts = [screen, first, second, artist].map((peer) => view(peer).misses[0]!.text);
  assert.deepEqual(texts, [null, close, null, close]);
  assert.ok(view(screen).misses[0]!.isClose);
  // Na metade do tempo aparece uma letra, sem mexer no relógio.
  const shown = () => letters(view(second).blanks);
  assert.equal(shown(), 0);
  const total = view(screen).remainingMs!;
  mock.timers.tick(total / 2);
  assert.equal(view(screen).phase, 'drawing');
  assert.equal(view(screen).remainingMs, total / 2);
  assert.equal(shown(), 1);
});

test('friends: each question is answered by the others, and being known pays', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('friends', players);
  const about = (player: FakePeer, wrong: [string, string]) =>
    act(player, {
      type: 'about',
      question: `Pergunta de ${player.room.you}`,
      right: 'Sim',
      wrong,
    });
  assert.equal(about(players[0]!, ['sim!', 'Não']), 'answers_repeat');
  for (const player of players) about(player, ['Não', 'Talvez']);
  const view = () => gameOf(screen, 'choice');
  assert.equal(view().gameId, 'friends');
  assert.equal(view().rounds, 3);
  const { authorId, options, prompt } = view();
  assert.equal(prompt, `Pergunta de ${authorId}`);
  assert.equal(view().result, null);
  const author = players.find((player) => player.room.you === authorId)!;
  const [first, second] = players.filter((player) => player !== author) as [FakePeer, FakePeer];
  const choose = (player: FakePeer, text: string) =>
    act(player, { type: 'choose', round: 1, option: options.indexOf(text) });
  choose(author, 'Sim');
  assert.deepEqual(view().answered, []);
  choose(first, 'Sim');
  choose(second, 'Não');
  const points = (player: FakePeer) =>
    view().result!.entries.find((entry) => entry.playerId === player.room.you)!.points;
  assert.equal(points(author), 50);
  assert.ok(points(first) >= 100);
  assert.equal(points(second), 0);
});

test('friends: a game without questions ends', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('friends', players);
  mock.timers.tick(screen.room.game!.remainingMs!);
  assert.equal(screen.room.phase, 'results');
});

test('memory: faces stay on the server, a pair plays again and a miss passes the turn', () => {
  const players = ['Ana', 'Bia'].map(join);
  play('memory', players);
  const view = () => gameOf(screen, 'memory');
  const holder = () => players.find((player) => player.room.you === view().turn)!;
  assert.ok(view().cards.every((card) => card.face === null));
  assert.equal(view().cards.length, MEMORY_PAIRS * 2);
  const other = players.find((player) => player !== holder())!;
  act(other, { type: 'flip', card: 0 });
  assert.ok(view().cards.every((card) => card.face === null));
  // Conhece as cartas aos poucos e joga até o fim.
  const known = new Map<number, string>();
  let misses = 0;
  for (let step = 0; view().phase !== 'reveal'; step++) {
    assert.ok(step < 500, 'memory never ends');
    const before = view().turn;
    const free = view().cards.flatMap((card, index) => (card.ownerId ? [] : [index]));
    const match = free.find((a) =>
      free.some((b) => a !== b && known.has(a) && known.get(a) === known.get(b)),
    );
    const first = match ?? free.find((index) => !known.has(index))!;
    act(holder(), { type: 'flip', card: first });
    known.set(first, view().cards[first]!.face!);
    const second =
      free.find((index) => index !== first && known.get(index) === known.get(first)) ??
      free.find((index) => index !== first && !known.has(index))!;
    act(holder(), { type: 'flip', card: second });
    known.set(second, view().cards[second]!.face!);
    if (view().phase === 'showing') {
      misses++;
      mock.timers.tick(2_000);
      assert.notEqual(view().turn, before);
    } else if (view().phase === 'playing') assert.equal(view().turn, before);
  }
  assert.ok(misses < 100);
  assert.equal(
    view().pairs.reduce((sum, entry) => sum + entry.pairs, 0),
    MEMORY_PAIRS,
  );
});

test('taps: impossible counts are capped and the total never goes down', () => {
  const players = ['Ana', 'Bia'].map(join);
  const [ana, bia] = players as [FakePeer, FakePeer];
  play('taps', players);
  act(ana, { type: 'taps', round: 1, count: 5 });
  assert.equal(gameOf(screen, 'taps').racers[0]!.count, 0);
  mock.timers.tick(4_000);
  assert.equal(gameOf(screen, 'taps').phase, 'go');
  mock.timers.tick(1_000);
  act(ana, { type: 'taps', round: 1, count: 900 });
  act(bia, { type: 'taps', round: 1, count: 9 });
  act(bia, { type: 'taps', round: 1, count: 3 });
  assert.deepEqual(
    gameOf(screen, 'taps').racers.map((racer) => racer.count),
    [25, 9],
  );
});

test('bomb: only a right answer passes it, and the holder scores nothing', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('bomb', players);
  const view = () => gameOf(screen, 'bomb');
  const holder = () => players.find((player) => player.room.you === view().holder)!;
  assert.equal(view().remainingMs, null);
  for (let index = 0; index < 8; index++) {
    const { step, holder: before } = view();
    act(holder(), { type: 'choose', round: step, option: 0 });
    assert.equal(view().step, step + 1);
    assert.equal(view().holder !== before, view().last!.right);
    // Resposta atrasada, da pergunta anterior.
    act(holder(), { type: 'choose', round: step, option: 0 });
    assert.equal(view().step, step + 1);
    if (view().last!.right) continue;
    // Quem erra não pode responder na mesma hora.
    act(holder(), { type: 'choose', round: step + 1, option: 0 });
    assert.equal(view().step, step + 1);
    mock.timers.tick(1_500);
  }
  const current = view().holder;
  // Quem cai não fica com a bomba.
  holder().drop();
  assert.notEqual(view().holder, current);
  mock.timers.tick(35_000);
  assert.equal(view().phase, 'reveal');
  for (const entry of view().entries!)
    assert.equal(entry.points === 0, entry.playerId === view().holder);
});

/** Deixa o tempo passar até a etapa chegar. */
const waitFor = (phase: RoomView['phase']) => {
  for (let second = 0; second < 3_000 && screen.room.phase !== phase; second++)
    mock.timers.tick(1_000);
  assert.equal(screen.room.phase, phase);
};
const crowd = (count: number) =>
  Array.from({ length: count }, (_, index) => join(`Jogador ${index}`));
const vote = (players: FakePeer[], choice: Vote) => {
  for (const player of players) player.say({ type: 'vote', choice });
};
const getReady = (players: FakePeer[]) => {
  for (const player of players) player.say({ type: 'ready', ready: true });
};

test('random vote draws a game that fits the players', () => {
  const players = crowd(2);
  for (let round = 0; round < 20; round++) {
    vote(players, 'random');
    assert.equal(screen.room.leadingVote, 'random');
    getReady(players);
    assert.equal(screen.room.phase, 'guide');
    const game = GAMES.find(({ id }) => id === screen.room.selectedGame)!;
    assert.ok(game.minPlayers <= 2);
    players[0]!.say({ type: 'host.lobby' });
  }
});

test('starts after a countdown with more than 75% ready', () => {
  const players = crowd(8);
  vote(players, 'quiz');
  getReady(players.slice(0, 6));
  assert.equal(screen.room.startsInMs, null, '75% is not enough');
  getReady(players.slice(6, 7));
  assert.equal(screen.room.startsInMs, TIMES.ready);
  players[6]!.say({ type: 'ready', ready: false });
  assert.equal(screen.room.startsInMs, null);
  mock.timers.tick(TIMES.ready);
  assert.equal(screen.room.phase, 'lobby');
  getReady(players.slice(6, 7));
  mock.timers.tick(TIMES.ready);
  assert.equal(screen.room.phase, 'guide');
  assert.equal(screen.room.startsInMs, null);
});

test('does not count down without a vote', () => {
  const players = crowd(8);
  getReady(players.slice(0, 7));
  assert.equal(screen.room.startsInMs, null);
});

test('tournament plays the drawn games in order and scores by position', () => {
  const players = crowd(4);
  vote(players, 'tournament');
  getReady(players);
  assert.equal(screen.room.phase, 'lineup');
  assert.equal(screen.room.tournament!.games.length, TOURNAMENT.standardSize);
  players[1]!.say({ type: 'host.lineup', size: 7 });
  assert.equal(screen.room.tournament!.games.length, TOURNAMENT.standardSize, 'host only');
  players[0]!.say({ type: 'host.lineup', size: 3 });
  const { games } = screen.room.tournament!;
  assert.equal(new Set(games).size, 3);
  assert.ok(games.some((id) => GAMES.find((game) => game.id === id)!.minPlayers > 1));
  getReady(players);
  for (const [index, id] of games.entries()) {
    assert.equal(screen.room.phase, 'guide');
    assert.equal(screen.room.selectedGame, id);
    assert.equal(screen.room.tournament!.index, index);
    waitFor('playing');
    waitFor('results');
    const { scores } = screen.room.results!;
    const first = TOURNAMENT.firstPlace * (index === 2 ? 2 : 1);
    for (const { points } of scores) assert.ok(points >= 0 && points <= first);
    players[0]!.say({ type: 'host.replay' });
    assert.equal(screen.room.phase, 'results', 'no replay in a tournament');
    if (index < 2) mock.timers.tick(TIMES.between);
  }
  const total = screen.room.tournament!.scores;
  const { rounds, highlights } = screen.room.tournament!;
  assert.equal(rounds.length, 3);
  assert.equal(highlights.length, 4);
  for (const { playerId, points } of total) {
    const sum = rounds.flat().filter((entry) => entry.playerId === playerId);
    assert.equal(
      sum.reduce((all, entry) => all + entry.points, 0),
      points,
    );
  }
  for (const player of screen.room.players)
    assert.equal(player.score, total.find((entry) => entry.playerId === player.id)!.points);
  mock.timers.tick(TIMES.results);
  assert.equal(screen.room.phase, 'lobby');
  assert.equal(screen.room.tournament, null);
});

test('tournament position points: ties share the place and zero earns nothing', () => {
  const players = crowd(4);
  vote(players, 'tournament');
  getReady(players);
  let found = false;
  for (let draw = 0; draw < 5_000 && !found; draw++) {
    players[0]!.say({ type: 'host.lineup', size: 3 });
    found = screen.room.tournament!.games[0] === 'taps';
  }
  assert.ok(found);
  getReady(players);
  getReady(players);
  const counts = [50, 50, 20, 0];
  for (let second = 0; second < 300 && screen.room.phase === 'playing'; second++) {
    const game = screen.room.game;
    if (game?.id === 'taps' && game.phase === 'go')
      players.forEach((player, index) =>
        player.say({
          type: 'game.action',
          action: { type: 'taps', round: game.round, count: counts[index]! },
        }),
      );
    mock.timers.tick(1_000);
  }
  assert.deepEqual(
    screen.room.results!.scores.map((entry) => entry.points),
    [1_000, 1_000, 500, 0],
  );
});

test('tournament swaps a game that no longer fits when players leave', () => {
  const players = crowd(3);
  vote(players, 'tournament');
  getReady(players);
  let found = false;
  const needsThree = (id: GameId) => GAMES.find((game) => game.id === id)!.minPlayers === 3;
  for (let draw = 0; draw < 5_000 && !found; draw++) {
    players[0]!.say({ type: 'host.lineup', size: 3 });
    found = needsThree(screen.room.tournament!.games[0]!);
  }
  assert.ok(found);
  getReady(players);
  assert.equal(screen.room.phase, 'guide');
  players[2]!.say({ type: 'player.leave' });
  getReady(players.slice(0, 2));
  // O jogo novo ganha o próprio guia.
  assert.equal(screen.room.phase, 'guide');
  assert.ok(!needsThree(screen.room.selectedGame!));
  getReady(players.slice(0, 2));
  assert.equal(screen.room.phase, 'playing');
});

test('shows how long a disconnected player keeps the seat', () => {
  const [ana, bia] = crowd(2);
  assert.equal(screen.room.players[1]!.leavesInMs, null);
  bia!.drop();
  assert.equal(screen.room.players[1]!.leavesInMs, TIMES.seat);
  mock.timers.tick(30_000);
  ana!.say({ type: 'vote', choice: 'quiz' });
  assert.equal(screen.room.players[1]!.leavesInMs, TIMES.seat - 30_000);
});

test('party time starts with the first match', () => {
  const players = crowd(2);
  mock.timers.tick(60_000);
  vote(players, 'quiz');
  assert.equal(screen.room.elapsedMs, null);
  play('quiz', players);
  assert.equal(screen.room.elapsedMs, 0);
  mock.timers.tick(5_000);
  players[0]!.say({ type: 'host.lobby' });
  assert.equal(screen.room.elapsedMs, 5_000);
});

test('results explain the score of each player', () => {
  const [ana, bia] = crowd(2);
  play('truth', [ana!, bia!]);
  // Ana responde sempre "Verdade" depois de 1 s; Bia não responde.
  let right = 0;
  while (screen.room.phase === 'playing') {
    const game = gameOf(screen, 'choice');
    if (game.phase === 'answering') {
      mock.timers.tick(1_000);
      ana!.say({ type: 'game.action', action: { type: 'choose', round: game.round, option: 0 } });
      mock.timers.tick(11_000);
      right += gameOf(screen, 'choice').result!.correct.includes(0) ? 1 : 0;
    } else mock.timers.tick(1_000);
  }
  const [first, second] = [ana!, bia!].map(
    (player) =>
      screen.room.results!.highlights.find((entry) => entry.playerId === player.room.you)!.items,
  );
  const best = right > 0;
  assert.deepEqual(first![0], { kind: 'right', value: right, of: 10, best });
  assert.deepEqual(second, [{ kind: 'right', value: 0, of: 10, best: false }]);
  if (best)
    assert.deepEqual(first!.slice(1), [
      { kind: 'averageTime', value: 1_000, of: null, best },
      { kind: 'firsts', value: right, of: null, best },
    ]);
});

test('tally joins the games of a tournament', () => {
  const total = new Tally();
  for (const [right, time] of [
    [3, 1_000],
    [1, 3_000],
  ] as const) {
    const game = new Tally();
    game.add('p1', 'right', right, 4);
    game.add('p1', 'averageTime', time);
    game.add('p2', 'right', 2, 4);
    game.add('gone', 'right', 4, 4);
    total.merge(game, (id) => (id === 'gone' ? null : id));
  }
  total.add('p2', 'gamesWon', 1);
  const [one, two] = total.highlights(['p1', 'p2']);
  assert.deepEqual(one!.items, [
    // Empate entre todos não é destaque de ninguém.
    { kind: 'right', value: 4, of: 8, best: false },
    { kind: 'averageTime', value: 2_000, of: null, best: true },
  ]);
  assert.deepEqual(two!.items[0], { kind: 'gamesWon', value: 1, of: null, best: true });
});

test('only the host turns the music off, even during a game', () => {
  const [ana, bia] = crowd(2);
  play('quiz', [ana!, bia!]);
  bia!.say({ type: 'host.option', key: 'music', value: false });
  assert.equal(screen.room.settings.options.music, true);
  ana!.say({ type: 'host.option', key: 'music', value: false });
  assert.equal(screen.room.settings.options.music, false);
  ana!.say({ type: 'host.option', key: 'guide', value: false });
  assert.equal(screen.room.settings.options.guide, true, 'other options only in the lobby');
});

/** Troca o servidor e reconecta todos, como as páginas fazem. */
const updateServer = (players: FakePeer[]) => {
  const saved = JSON.parse(JSON.stringify(hub.suspend()));
  hub = new Hub();
  hub.restore(saved);
  const { code } = screen;
  const next = new FakePeer(hub);
  assert.equal(next.say({ type: 'screen.join', code, token: screen.token }), null);
  screen = next;
  return players.map(({ token }) => {
    const peer = new FakePeer(hub);
    assert.equal(peer.say({ type: 'player.resume', code, token }), null);
    return peer;
  });
};

test('an update waits for the match, blocks new ones and keeps the room', () => {
  let players = crowd(3);
  players[0]!.say({ type: 'host.option', key: 'music', value: false });
  play('taps', players);
  hub.announceUpdate();
  assert.equal(screen.room.updating, true);
  assert.equal(hub.playingCount, 1);
  for (let second = 0; second < 300 && screen.room.phase === 'playing'; second++) {
    const { game } = screen.room;
    if (game?.id === 'taps' && game.phase === 'go')
      players[1]!.say({
        type: 'game.action',
        action: { type: 'taps', round: game.round, count: 30 },
      });
    mock.timers.tick(1_000);
  }
  assert.equal(screen.room.phase, 'results');
  assert.equal(hub.playingCount, 0);
  players[0]!.say({ type: 'host.replay' });
  getReady(players);
  mock.timers.tick(TIMES.results);
  assert.equal(screen.room.phase, 'results', 'nothing starts during the update');

  const before = screen.room;
  assert.ok(before.players[1]!.score > 0);
  players = updateServer(players);
  assert.equal(screen.room.updating, false);
  assert.deepEqual(
    screen.room.players,
    before.players.map((player) => ({ ...player, ready: false })),
  );
  assert.deepEqual(screen.room.results, before.results);
  assert.deepEqual(screen.room.history, before.history);
  assert.equal(screen.room.settings.options.music, false);
  getReady(players);
  assert.equal(screen.room.phase, 'lobby');
  play('quiz', players);
});

test('every game ends on its own, even if nobody plays', () => {
  const players = crowd(4);
  for (const index of [1, 2, 3])
    players[0]!.say({
      type: 'host.addQuestion',
      question: { question: `Pergunta ${index}`, right: 'a', wrong: ['b', 'c', 'd'] },
    });
  const stuck: GameId[] = [];
  for (const { id } of GAMES) {
    play(id, players);
    for (let second = 0; second < 2_400 && screen.room.phase === 'playing'; second++)
      mock.timers.tick(1_000);
    if (screen.room.phase === 'playing') stuck.push(id);
    players[0]!.say({ type: 'host.lobby' });
  }
  assert.deepEqual(stuck, []);
});

test('a tournament continues after an update, even with a match interrupted', () => {
  let players = crowd(4);
  vote(players, 'tournament');
  getReady(players);
  getReady(players);
  getReady(players);
  waitFor('results');
  const before = screen.room.tournament;
  players = updateServer(players);
  assert.equal(screen.room.phase, 'results');
  assert.deepEqual(screen.room.tournament, before);
  getReady(players);
  assert.equal(screen.room.phase, 'guide');
  getReady(players);
  assert.equal(screen.room.phase, 'playing');
  updateServer(players);
  assert.equal(screen.room.phase, 'guide');
  assert.equal(screen.room.tournament!.index, 1);
});

test('rooms go back to normal if the update never comes', () => {
  const players = crowd(2);
  hub.announceUpdate();
  vote(players, 'quiz');
  getReady(players);
  assert.equal(screen.room.phase, 'lobby');
  // Mantém a sala viva até o prazo.
  mock.timers.tick(30 * 60_000);
  assert.equal(screen.room.updating, false);
  assert.equal(screen.room.phase, 'guide');
});

test('idle rooms get a real countdown, and anyone can skip it without losing anything', () => {
  let players = crowd(4);
  play('quiz', players);
  const { game } = screen.room;
  assert.equal(game?.id, 'choice');
  // Uma pessoa em cada opção: alguém sempre acerta.
  for (const option of [0, 1, 2, 3]) act(players[option]!, { type: 'choose', round: 1, option });
  waitFor('results');
  players[0]!.say({ type: 'host.lobby' });
  assert.ok(screen.room.players.some(({ score }) => score > 0));

  assert.equal(screen.room.updateMs, null);
  hub.announceUpdate();
  assert.equal(screen.room.updateMs, 120_000);
  assert.equal(hub.holdingCount, 1, 'the server waits for the countdown');
  mock.timers.tick(30_000);
  // Um segundo aviso não recomeça a contagem.
  hub.announceUpdate();
  assert.equal(screen.room.updateMs, 90_000);

  const before = screen.room;
  assert.equal(players[2]!.say({ type: 'update.now' }), null);
  assert.equal(screen.room.updateMs, 0);
  assert.equal(players[0]!.room.updateMs, 0);
  assert.equal(hub.holdingCount, 0);
  const sent = screen.log.length;
  screen.say({ type: 'update.now' });
  assert.equal(screen.log.length, sent, 'a second tap changes nothing');

  players = updateServer(players);
  assert.equal(screen.room.updating, false);
  assert.equal(screen.room.updateMs, null);
  assert.deepEqual(screen.room.players, before.players);
  assert.deepEqual(screen.room.history, before.history);
  play('quiz', players);
});

test('the countdown ends on its own, and an empty server does not wait for it', () => {
  const players = crowd(2);
  hub.announceUpdate();
  mock.timers.tick(120_000);
  assert.equal(screen.room.updateMs, 0);
  assert.equal(hub.holdingCount, 0);
  const next = new Hub();
  next.announceUpdate();
  assert.equal(next.holdingCount, 0);
  for (const peer of [...players, screen]) peer.drop();
  hub.announceUpdate();
  assert.equal(hub.holdingCount, 0);
});

test('nobody skips the wait while another room is playing', () => {
  const players = crowd(2);
  play('quiz', players);
  const other = new FakePeer(hub);
  other.say({ type: 'screen.create' });
  hub.announceUpdate();
  assert.equal(other.room.updating, true);
  assert.equal(other.room.updateMs, null);
  other.say({ type: 'update.now' });
  players[0]!.say({ type: 'update.now' });
  assert.equal(other.room.updateMs, null);
  assert.equal(screen.room.phase, 'playing');
  assert.equal(hub.holdingCount, 1);

  // A partida acaba: a outra sala fica sabendo e já pode adiantar.
  mock.timers.tick(10_000);
  players[0]!.say({ type: 'host.lobby' });
  assert.equal(screen.room.updateMs, 110_000);
  mock.timers.tick(1_000);
  assert.equal(other.room.updateMs, 109_000);
  other.say({ type: 'update.now' });
  assert.equal(screen.room.updateMs, 0);
  assert.equal(hub.holdingCount, 0);
});

test('truth: a surer answer pays more and a mistake costs points', () => {
  const players = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  players[0]!.say({ type: 'host.option', key: 'speedBonus', value: false });
  play('truth', players);
  const { prompt } = gameOf(screen, 'choice');
  const right = FACTS.find((fact) => fact.text.pt === prompt)!.answer ? 0 : 1;
  act(players[0]!, { type: 'choose', round: 1, option: right, bet: 2 });
  assert.equal(gameOf(screen, 'choice').result, null);
  act(players[1]!, { type: 'choose', round: 1, option: 1 - right, bet: 2 });
  act(players[2]!, { type: 'choose', round: 1, option: right });
  act(players[3]!, { type: 'choose', round: 1, option: 1 - right, bet: 1 });
  const { entries } = gameOf(screen, 'choice').result!;
  const pointsOf = (peer: FakePeer) =>
    entries.find((entry) => entry.playerId === peer.room.you)!.points;
  assert.deepEqual(players.map(pointsOf), [200, -200, 50, -50]);
});

test('a screen carries the seen questions to its next party', () => {
  const seenBy = (peer: FakePeer) =>
    peer.log.flatMap((message) => (message.type === 'seen' ? [message.seen] : [])).at(-1);
  const playQuiz = (panel: FakePeer): string[] => {
    screen = panel;
    const ana = join('Ana');
    play('quiz', [ana]);
    const before = seenBy(panel);
    const prompts: string[] = [];
    while (ana.room.phase === 'playing') {
      prompts.push(gameOf(panel, 'choice').prompt);
      // Durante a partida, nada sai do servidor.
      assert.equal(seenBy(panel), before);
      act(ana, { type: 'choose', round: prompts.length, option: 0 });
      mock.timers.tick(6_000);
    }
    assert.ok(!ana.log.some((message) => message.type === 'seen'));
    return prompts;
  };
  const all: string[] = [];
  let seen: SeenQuestions | undefined;
  // O banco inteiro sai antes da primeira repetição.
  for (let party = 0; party < Math.floor(QUIZ_QUESTIONS.length / 8); party++) {
    const panel = new FakePeer(hub, `panel${party}`);
    assert.equal(panel.say({ type: 'screen.create', seen }), null);
    all.push(...playQuiz(panel));
    seen = seenBy(panel);
  }
  assert.equal(new Set(all).size, all.length);
});

test('teams: balanced when turned on, changed only in the lobby and kept in an update', () => {
  const players = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  const teams = () => screen.room.players.map((player) => player.team);
  assert.deepEqual(teams(), [null, null, null, null]);
  players[1]!.say({ type: 'host.option', key: 'teams', value: true });
  assert.deepEqual(teams(), [null, null, null, null]);
  players[0]!.say({ type: 'host.option', key: 'teams', value: true });
  assert.deepEqual(teams(), [0, 1, 0, 1]);
  players[0]!.say({ type: 'team', team: 1 });
  // Quem chega vai para o time menor.
  join('Enzo');
  assert.deepEqual(teams(), [1, 1, 0, 1, 0]);
  const next = new Hub();
  next.restore(JSON.parse(JSON.stringify(hub.suspend())));
  hub = next;
  screen = Object.assign(new FakePeer(hub), { code: screen.code });
  screen.say({ type: 'screen.join', code: screen.code });
  assert.deepEqual(teams(), [1, 1, 0, 1, 0]);
});

test('reactions go to the screens and to every device, at a limited pace', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  const sent = () => screen.log.filter((message) => message.type === 'reaction');
  const states = ana.log.length;
  ana.say({ type: 'react', reaction: 'fire' });
  ana.say({ type: 'react', reaction: 'love' });
  bia.say({ type: 'react', reaction: 'wow' });
  assert.deepEqual(sent(), [
    { type: 'reaction', playerId: ana.room.you, reaction: 'fire' },
    { type: 'reaction', playerId: bia.room.you, reaction: 'wow' },
  ]);
  assert.deepEqual(ana.log.slice(states), sent());
  assert.deepEqual(bia.log.slice(-2), sent());
  mock.timers.tick(400);
  ana.say({ type: 'react', reaction: 'love' });
  assert.equal(sent().length, 3);
});

const boss = (peer: FakePeer) => {
  const { game } = peer.room;
  assert.equal(game?.id, 'boss');
  return game as Extract<GameView, { id: 'boss' }>;
};

test('robots fill the room, are always ready and give their seat to people', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  bia.say({ type: 'host.robot', level: 1 });
  assert.equal(screen.room.players.length, 2, 'only the owner adds robots');
  for (let index = 0; index < LIMITS.playersPerRoom; index++)
    ana.say({ type: 'host.robot', level: 2 });
  assert.equal(screen.room.players.length, LIMITS.playersPerRoom);
  const robots = screen.room.players.filter((player) => player.robot !== null);
  assert.equal(robots.length, LIMITS.playersPerRoom - 2);
  assert.ok(robots.every((player) => player.avatar === 'bot'));
  assert.ok(robots.every((player) => player.ready && player.connected && !player.leavesInMs));
  assert.equal(new Set(robots.map((player) => player.name)).size, robots.length);
  // Os jogos de conversa continuam exigindo três pessoas.
  for (const peer of [ana, bia]) peer.say({ type: 'vote', choice: 'bluff' });
  for (const peer of [ana, bia]) peer.say({ type: 'ready', ready: true });
  assert.notEqual(screen.room.selectedGame, 'bluff');
  ana.say({ type: 'host.lobby' });

  join('Caio');
  assert.equal(screen.room.players.length, LIMITS.playersPerRoom);
  assert.ok(screen.room.players.some((player) => player.name === 'Caio'));
  const robot = screen.room.players.find((player) => player.robot !== null)!;
  ana.say({ type: 'host.kick', playerId: robot.id });
  assert.equal(screen.room.players.length, LIMITS.playersPerRoom - 1);
});

test('robots alone do not keep the room open or become host', () => {
  const ana = join('Ana');
  ana.say({ type: 'host.robot', level: 0 });
  ana.drop();
  mock.timers.tick(TIMES.seat);
  assert.ok(screen.room.players.every((player) => !player.host));
  const bia = join('Bia');
  assert.equal(bia.room.players.find((player) => player.host)?.name, 'Bia');
  bia.drop();
  mock.timers.tick(TIMES.seat);
  mock.timers.tick(TIMES.empty);
  assert.equal(hub.roomCount, 0);
});

test('robots play every game that does not depend on conversation', () => {
  const ana = join('Ana');
  for (const level of [0, 1, 2] as const) ana.say({ type: 'host.robot', level });
  for (const index of [1, 2, 3])
    ana.say({
      type: 'host.addQuestion',
      question: { question: `${index}?`, right: 'Sim', wrong: ['Não', 'Talvez', 'Nunca'] },
    });
  for (const { id } of GAMES.filter((game) => !game.humansOnly)) {
    // Em jogos de sorte, uma partida pode acabar em zero sem ninguém ter errado.
    let hasScored = false;
    for (let match = 0; match < 4 && !hasScored; match++) {
      play(id, [ana]);
      for (let step = 0; step < 6_000 && screen.room.phase === 'playing'; step++)
        mock.timers.tick(250);
      assert.equal(screen.room.phase, 'results', `${id} must end`);
      const { scores } = screen.room.results!;
      // Nas perguntas da casa, o dono só apresenta.
      assert.equal(scores.length, id === 'house' ? 3 : 4, id);
      hasScored = scores.some(({ playerId, points }) => playerId !== ana.room.you && points > 0);
      ana.say({ type: 'host.lobby' });
    }
    assert.ok(hasScored, `the robots must score in ${id}`);
  }
});

test('boss: the attack color is only on the screen, and the team wins or loses together', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  play('boss', [ana, bia]);
  const start = boss(ana);
  assert.equal(start.life, start.maxLife);
  assert.equal(boss(screen).challenge, null, 'the challenge is private');

  // Quem erra fere o grupo e espera um pouco.
  const answer = (peer: FakePeer) =>
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: boss(peer).step, option: 0 },
    });
  while (boss(ana).energy === 100 && boss(ana).phase === 'fighting') answer(ana);
  assert.ok(boss(ana).energy < 100);
  const { step } = boss(ana);
  answer(ana);
  assert.equal(boss(ana).step, step, 'a wrong answer must lock the device');

  while (boss(screen).phase === 'fighting') mock.timers.tick(1_000);
  assert.equal(boss(screen).phase, 'defending');
  const color = boss(screen).attackColor!;
  assert.equal(boss(ana).attackColor, null);
  for (const peer of [ana, bia])
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: boss(peer).step, option: color },
    });
  assert.equal(boss(screen).phase, 'fighting');
  assert.ok(boss(screen).fighters.every((fighter) => fighter.blocks === 1));

  // Sem ninguém lutando, os ataques vencem.
  while (screen.room.phase === 'playing' && boss(screen).phase !== 'reveal') mock.timers.tick(500);
  assert.equal(boss(screen).won, false);
  mock.timers.tick(10_000);
  assert.equal(screen.room.phase, 'results');
});

const viewOf = <Id extends GameView['id']>(peer: FakePeer, id: Id) => {
  const { game } = peer.room;
  assert.equal(game?.id, id);
  return game as Extract<GameView, { id: Id }>;
};

test('defuse: the operator never holds the answer, and the group solves it together', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('defuse', players);
  assert.deepEqual(viewOf(screen, 'defuse').manual, [], 'the screen has no manual');
  const rows = players.flatMap((peer) => viewOf(peer, 'defuse').manual);
  assert.equal(rows.length, 16);
  const find = (page: string, key: number) =>
    rows.find((row) => row.page === page && row.key === key)!;
  const needed = () => {
    const { current } = viewOf(screen, 'defuse');
    if (current.kind === 'wires') return [find('wires', current.wires[0]!)];
    const symbol = find('symbols', current.symbol);
    return current.kind === 'color' ? [symbol] : [symbol, find('codes', symbol.value)];
  };
  const press = (option: number) => {
    const { operatorId, step } = viewOf(screen, 'defuse');
    for (const peer of players)
      if (peer.room.you === operatorId)
        peer.say({ type: 'game.action', action: { type: 'choose', round: step, option } });
  };
  const before = viewOf(screen, 'defuse').remainingMs!;
  press(needed().at(-1)!.value === 0 ? 1 : 0);
  assert.equal(viewOf(screen, 'defuse').mistakes, 1);
  assert.ok(viewOf(screen, 'defuse').remainingMs! <= before - 10_000);
  while (viewOf(screen, 'defuse').phase === 'playing') {
    const { operatorId } = viewOf(screen, 'defuse');
    const operator = players.find((peer) => peer.room.you === operatorId)!;
    for (const row of needed())
      assert.ok(
        !viewOf(operator, 'defuse').manual.some(
          ({ page, key }) => page === row.page && key === row.key,
        ),
        'the operator must ask the others',
      );
    press(needed().at(-1)!.value);
  }
  assert.equal(viewOf(screen, 'defuse').won, true);
});

test('defuse: a dropped player never blocks the bomb', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('defuse', players);
  players[1]!.drop();
  const { operatorId } = viewOf(screen, 'defuse');
  assert.notEqual(operatorId, players[1]!.room.you);
  mock.timers.tick(90_000);
  assert.equal(viewOf(screen, 'defuse').won, false);
});

test('tune: only the guide sees the spot, and the group average scores', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('tune', players);
  const { guideId } = viewOf(screen, 'tune');
  const guide = players.find((peer) => peer.room.you === guideId)!;
  const others = players.filter((peer) => peer !== guide);
  const target = viewOf(guide, 'tune').target!;
  for (const peer of [screen, ...others]) assert.equal(viewOf(peer, 'tune').target, null);
  others[0]!.say({ type: 'game.action', action: { type: 'clue', text: 'intruso' } });
  assert.equal(viewOf(screen, 'tune').phase, 'clue', 'only the guide gives the clue');
  guide.say({ type: 'game.action', action: { type: 'clue', text: 'sorvete' } });
  // Um para cada lado: a média cai no ponto.
  others.forEach((peer, index) => {
    peer.say({ type: 'game.action', action: { type: 'guess', value: target + (index ? 4 : -4) } });
    peer.say({ type: 'game.action', action: { type: 'seen' } });
  });
  const { result, phase } = viewOf(screen, 'tune');
  assert.equal(phase, 'reveal');
  assert.ok(result!.entries.every((entry) => entry.points >= 100));
});

test('the audience bets, reacts, keeps its place and takes a free seat', () => {
  const players = Array.from({ length: LIMITS.playersPerRoom }, (_, index) => join(`P${index}`));
  const guest = join('Gabi');
  assert.equal(guest.room.players.length, LIMITS.playersPerRoom);
  assert.equal(guest.room.audience[0]!.name, 'Gabi');
  // O apelido vale para os dois grupos, e a plateia não joga nem vota.
  assert.equal(
    new FakePeer(hub).say({
      type: 'player.join',
      code: screen.code,
      name: 'gabi',
      avatar: 'fox',
    }),
    'name_taken',
  );
  assert.equal(guest.say({ type: 'vote', choice: 'quiz' }), 'invalid_message');
  guest.say({ type: 'react', reaction: 'fire' });
  assert.ok(
    screen.log.some(
      (item) => item.type === 'reaction' && item.playerId === guest.room.audience[0]!.id,
    ),
  );

  // Fora do jogo não há aposta.
  guest.say({ type: 'audience.pick', playerId: 'p1' });
  assert.equal(guest.room.yourPick, null);
  play('math', players);
  guest.say({ type: 'audience.pick', playerId: 'p1' });
  assert.equal(guest.room.yourPick, 'p1');
  assert.equal(screen.room.yourPick, null);
  assert.equal(screen.room.audience[0]!.hasPicked, true);
  mock.timers.tick(TIMES.bets);
  assert.equal(guest.room.betsMs, null);
  guest.say({ type: 'audience.pick', playerId: 'p2' });
  assert.equal(guest.room.yourPick, 'p1');

  // Quem cai volta para o mesmo lugar.
  guest.drop();
  const back = new FakePeer(hub);
  assert.equal(back.say({ type: 'player.resume', code: screen.code, token: guest.token }), null);
  assert.equal(back.room.audience.length, 1);

  players[0]!.say({ type: 'host.lobby' });
  back.say({ type: 'audience.seat' });
  assert.equal(back.room.audience.length, 1);
  players.at(-1)!.say({ type: 'player.leave' });
  back.say({ type: 'audience.seat' });
  assert.equal(back.room.audience.length, 0);
  assert.equal(back.room.players.at(-1)?.name, 'Gabi');
  // A sessão continua a mesma na vaga nova.
  back.drop();
  const again = new FakePeer(hub);
  assert.equal(again.say({ type: 'player.resume', code: screen.code, token: guest.token }), null);
  assert.equal(again.room.players.length, LIMITS.playersPerRoom);
});

test('tug of war: right answers pull the rope to the side of the team', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('tug', players);
  const view = (peer: FakePeer) => peer.room.game as TugView;
  const { sides } = view(screen);
  assert.deepEqual([...sides[0], ...sides[1]].sort(), ['p1', 'p2', 'p3']);
  assert.ok(sides[0].length && sides[1].length);
  assert.equal(view(screen).challenge, null);
  // Só o segundo time responde, tentando as opções até acertar.
  const puller = players.find((peer) => peer.room.you === sides[1][0])!;
  for (let turn = 0; turn < 200 && view(puller).phase === 'pulling'; turn++) {
    puller.say({
      type: 'game.action',
      action: { type: 'choose', round: view(puller).step, option: turn % 4 },
    });
    assert.ok(view(screen).rope >= 0);
    mock.timers.tick(500);
  }
  assert.equal(view(screen).phase, 'reveal');
  assert.equal(view(screen).winner, 1);
  assert.deepEqual(view(screen).wins, [0, 1]);
});

test('maze: every cell is reachable', () => {
  for (let count = 0; count < 20; count++) {
    const maze = buildMaze(9, 6, Math.random);
    const seen = new Set([0]);
    for (const cell of seen)
      [-9, 1, 9, -1].forEach((step, direction) => {
        if (maze.cells[cell]! & (1 << direction)) seen.add(cell + step);
      });
    assert.equal(seen.size, 54);
  }
});

test('maze: each device only walks its own directions, and the exit is worth points to all', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('maze', players);
  const view = () => screen.room.game as MazeView;
  assert.ok(view().holders.every((ids) => ids.length === 1));
  const walk = (peer: FakePeer, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round: 1, option } });
  const open = [0, 1, 2, 3].find((direction) => view().cells[0]! & (1 << direction))!;
  for (const peer of players) if (!view().holders[open]!.includes(peer.room.you!)) walk(peer, open);
  assert.equal(view().position, 0);
  // Da saída para trás: cada casa guarda a direção que leva até ela.
  const { cells, width, exit } = view();
  const way = new Map([[exit, -1]]);
  for (const cell of way.keys())
    [-width, 1, width, -1].forEach((step, side) => {
      if (cells[cell]! & (1 << side) && !way.has(cell + step)) way.set(cell + step, (side + 2) % 4);
    });
  while (view().phase === 'playing') {
    const option = way.get(view().position)!;
    walk(
      players.find((peer) => view().holders[option]!.includes(peer.room.you!))!,
      option,
    );
    mock.timers.tick(200);
  }
  assert.equal(view().won, true);
  while (screen.room.game) mock.timers.tick(1_000);
  assert.ok(screen.room.players.every((player) => player.score >= 100));
});

test('maze: the directions of a dropped player go to everyone', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('maze', [ana, bia]);
  bia.drop();
  assert.ok((screen.room.game as MazeView).holders.every((ids) => ids.includes('p1')));
});

test('silent: numbers stay secret, and playing too early costs a life', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('silent', players);
  const view = (peer: FakePeer) => peer.room.game as SilentView;
  assert.deepEqual(view(screen).yourCards, []);
  const inOrder = () =>
    players
      .filter((peer) => view(peer).yourCards.length)
      .sort((a, b) => view(a).yourCards[0]! - view(b).yourCards[0]!);
  const drop = (peer: FakePeer, value = view(peer).yourCards[0]!) =>
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: view(peer).round, option: value },
    });
  const [low, middle, high] = inOrder();
  drop(low!, view(middle!).yourCards[0]);
  assert.equal(view(screen).pile.length, 0);
  drop(middle!);
  assert.equal(view(screen).lives, 2);
  assert.deepEqual(
    view(screen).mistake!.skipped.map((card) => card.playerId),
    [low!.room.you],
  );
  drop(high!);
  assert.equal(view(screen).phase, 'reveal');
  assert.equal(view(screen).won, true);
  // Na segunda rodada, dois números para cada um, todos na ordem.
  while (view(screen).phase === 'reveal') mock.timers.tick(1_000);
  assert.ok(players.every((peer) => view(peer).yourCards.length === 2));
  while (view(screen).phase === 'playing') {
    drop(inOrder()[0]!);
    mock.timers.tick(200);
  }
  assert.equal(view(screen).won, true);
  assert.equal(view(screen).lives, 2);
});

test('four in a row: finds lines in every direction and full columns', () => {
  const board = (marks: number[]) =>
    Array.from({ length: 42 }, (_, cell) => (marks.includes(cell) ? 1 : 0));
  for (const line of [
    [35, 36, 37, 38],
    [14, 21, 28, 35],
    [17, 25, 33, 41],
    [20, 26, 32, 38],
  ])
    assert.deepEqual(lineAt(board(line), line[1]!).sort(), line);
  // A linha não continua do outro lado do tabuleiro.
  assert.deepEqual(lineAt(board([5, 6, 7, 8]), 6), []);
  assert.equal(landing(board([]), 3), 38);
  assert.equal(landing(board([3, 10, 17, 24, 31, 38]), 3), null);
});

test('four in a row: pairs play at the same time, the odd one rests and slow turns are played', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('four', players);
  const view = () => screen.room.game as FourView;
  assert.equal(view().boards.length, 1);
  const { resting } = view();
  const [first, second] = view().boards[0]!.players.map((id) =>
    players.find((peer) => peer.room.you === id)!,
  );
  const drop = (peer: FakePeer, option: number) =>
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: view().boards[0]!.moves, option },
    });
  drop(second!, 0);
  assert.equal(view().boards[0]!.moves, 0);
  for (let turn = 0; turn < 3; turn++) {
    drop(first!, 0);
    drop(second!, 1);
  }
  drop(first!, 0);
  assert.equal(view().boards[0]!.result, 0);
  assert.equal(view().phase, 'reveal');
  while (view().phase === 'reveal') mock.timers.tick(1_000);
  assert.notEqual(view().resting, resting);
  for (let second = 0; second < 25; second++) mock.timers.tick(1_000);
  assert.equal(view().boards[0]!.moves, 1);
  // A vitória vale 100, e quem descansou não sai no prejuízo.
  while (screen.room.game) mock.timers.tick(1_000);
  const score = (id: string) => screen.room.players.find((player) => player.id === id)!.score;
  assert.ok(score(first!.room.you!) >= 100);
  assert.ok(score(resting!) >= 50);
});

const emptyUltimate: UltimateBoard = {
  players: ['a', 'b'],
  cells: Array(81).fill(0),
  owners: Array(9).fill(0),
  target: null,
  last: null,
  turn: 0,
  moves: 0,
  remainingMs: 0,
  result: null,
  line: [],
};

test('ultimate: a move picks the next small board, and a decided one frees the choice', () => {
  assert.equal(openCells(emptyUltimate).length, 81);
  // Casa 2 do tabuleiro 4: o outro joga no tabuleiro 2.
  const sent = place(emptyUltimate, 4 * 9 + 2);
  assert.equal(sent.target, 2);
  assert.deepEqual(openCells(sent), [18, 19, 20, 21, 22, 23, 24, 25, 26]);
  // Vencer o tabuleiro 0 pela casa 0 manda para ele mesmo, já decidido: escolha livre, menos nele.
  const cells = emptyUltimate.cells.with(1, 1).with(2, 1);
  const free = place({ ...emptyUltimate, cells }, 0);
  assert.equal(free.owners[0], 1);
  assert.equal(free.target, null);
  assert.equal(openCells(free).length, 72);
});

test('ultimate: three small boards in a row win, and ties belong to nobody', () => {
  const cells = emptyUltimate.cells.with(18, 1).with(19, 1);
  const owned = (owners: number[]) => place({ ...emptyUltimate, cells, owners }, 20);
  const won = owned([1, 1, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(won.result, 0);
  assert.deepEqual(won.line, [0, 1, 2]);
  assert.equal(owned([3, 3, 0, 0, 0, 0, 0, 0, 0]).result, null);
  assert.equal(owned([2, 1, 0, 1, 2, 2, 2, 1, 1]).result, 'draw');
  // Um tabuleiro cheio e sem linha não é de ninguém.
  const full = [1, 2, 1, 1, 2, 2, 2, 1, 0];
  assert.equal(place({ ...emptyUltimate, cells: [...full, ...Array(72).fill(0)] }, 8).owners[0], 3);
});

test('ultimate: only the player on turn moves, only where allowed, and who left stops delaying', () => {
  const players = ['Ana', 'Bia'].map(join);
  play('ultimate', players);
  const board = () => (screen.room.game as UltimateView).boards[0]!;
  const [first, second] = board().players.map((id) =>
    players.find((peer) => peer.room.you === id)!,
  );
  const mark = (peer: FakePeer, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round: board().moves, option } });
  mark(second!, 0);
  assert.equal(board().moves, 0);
  mark(first!, 2);
  assert.equal(board().target, 2);
  mark(second!, 0);
  assert.equal(board().moves, 1);
  mark(second!, 18);
  assert.equal(board().moves, 2);
  // Sem ninguém jogando, as duas primeiras jogadas de cada um usam o tempo todo, e as outras não.
  for (let second = 0; second < 84; second++) mock.timers.tick(1_000);
  const { moves } = board();
  for (let second = 0; second < 21; second++) mock.timers.tick(1_000);
  assert.ok(board().moves >= moves + 3);
});

test('ultimate: a robot takes the winning cell and beats random moves', () => {
  let seed = 7;
  const random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
  const context = {
    players: ['a', 'b'],
    rules: { seconds: 20, rounds: 1 },
    hasLeft: () => false,
    random,
  } as unknown as GameContext;
  let wins = 0;
  for (let match = 0; match < 6; match++) {
    const game = new UltimateGame(context, 0);
    const view = () => game.view(null, 0);
    while (view().phase === 'playing') {
      const { players, turn } = view().boards[0]!;
      const id = players[turn];
      game.act(id, game.robotMove(id, id === 'a' ? 1 : 0)!.action(), 0);
    }
    const { players, result } = view().boards[0]!;
    if (result !== null && result !== 'draw' && players[result] === 'a') wins++;
  }
  assert.ok(wins >= 5, `won ${wins} of 6`);
});

test('conquest: a right answer takes a touching cell, and the screen has no question', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('conquest', [ana, bia]);
  const view = (peer: FakePeer) => peer.room.game as ConquestView;
  assert.equal(view(screen).challenge, null);
  assert.deepEqual(view(screen).totals, [5, 5]);
  const choose = (option: number) =>
    ana.say({ type: 'game.action', action: { type: 'choose', round: view(ana).step, option } });
  for (let turn = 0; turn < 120 && !view(ana).targets.length; turn++) {
    choose(turn % 4);
    mock.timers.tick(700);
  }
  const { targets } = view(ana);
  assert.equal(targets.length, 5);
  assert.deepEqual(view(bia).targets, []);
  const far = view(ana).cells.findIndex((owner, cell) => owner === null && !targets.includes(cell));
  choose(far);
  assert.equal(view(ana).cells[far], null);
  choose(targets[0]!);
  assert.notEqual(view(screen).cells[targets[0]!], null);
  assert.equal(view(screen).totals[0] + view(screen).totals[1], 11);
  assert.ok(view(ana).challenge);
});

test('a game that breaks ends only its own match', (context) => {
  const players = ['Ana', 'Bia'].map(join);
  play('bowling', players);
  assert.equal(screen.room.phase, 'playing');
  const log = context.mock.method(console, 'error', () => {});
  context.mock.method(BowlingGame.prototype, 'advance', () => {
    throw new Error('broken');
  });
  mock.timers.tick(120_000);
  assert.equal(log.mock.callCount(), 1);
  assert.ok(!screen.room.game);
  assert.equal(screen.room.players.length, 2);
});

test('duel: same questions for both, secret bets, and the winner stays', (context) => {
  // Sorteio fixo, para o resultado mudar o mínimo entre as rodadas de teste.
  let seed = 7;
  context.mock.method(
    Math,
    'random',
    () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647,
  );
  const players = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  // Tempo de sobra: em 30 s, quem chuta às vezes não acerta nenhuma.
  players[0]!.say({ type: 'host.rule', gameId: 'duel', key: 'seconds', value: 90 });
  play('duel', players);
  const view = (peer = screen) => peer.room.game as DuelView;
  const peerOf = (id: string) => players.find((peer) => peer.room.you === id)!;
  const [first, second] = view().duelists.map(peerOf);
  const others = players.filter((peer) => peer !== first && peer !== second);
  const choose = (peer: FakePeer, round: number, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round, option } });
  // Quem duela não aposta.
  choose(first!, 1, 0);
  assert.equal(view().bets.length, 0);
  choose(others[0]!, 1, 0);
  assert.deepEqual(view().bets, [{ playerId: others[0]!.room.you, on: null }]);
  choose(others[1]!, 1, 1);
  assert.equal(view().phase, 'playing');
  assert.equal(view().challenge, null);
  assert.deepEqual(view(first).challenge, view(second).challenge);
  for (let turn = 0; turn < 60 && view().phase === 'playing'; turn++) {
    choose(first!, view(first).step, turn % 4);
    if (view().phase === 'playing') mock.timers.tick(100);
    if (view(first).lockedMs) mock.timers.tick(1_500);
  }
  // Pelos cinco acertos ou pelo tempo, só o primeiro acertou.
  while (view().phase === 'playing') mock.timers.tick(1_000);
  assert.equal(view().winner, 0);
  while (view().phase === 'reveal') mock.timers.tick(1_000);
  assert.equal(view().duelists[0], first!.room.you);
  assert.notEqual(view().duelists[1], second!.room.you);
});

test('rock, paper, scissors: what beats what', () => {
  assert.equal(beats(1, 0), 0);
  assert.equal(beats(2, 1), 0);
  assert.equal(beats(0, 2), 0);
  assert.equal(beats(0, 1), 1);
  assert.equal(beats(2, 2), 'draw');
  assert.equal(beats(null, 0), 1);
});

test('rock, paper, scissors: hands are secret, and losers join the fans until one is left', () => {
  const players = ['Ana', 'Bia', 'Caio', 'Duda', 'Enzo'].map(join);
  play('rps', players);
  const view = () => screen.room.game as RpsView;
  assert.equal(view().pairs.length, 2);
  assert.ok(view().resting);
  for (let turn = 0; turn < 100 && view().phase !== 'reveal'; turn++) {
    for (const { players: ids } of view().pairs)
      ids.forEach((id, seat) => {
        const peer = players.find((item) => item.room.you === id)!;
        peer.say({
          type: 'game.action',
          action: { type: 'choose', round: view().step, option: seat ? 0 : 1 },
        });
        if (view().phase === 'choosing')
          assert.ok(view().pairs.every((pair) => pair.winner !== null || pair.hands[0] === null));
      });
    mock.timers.tick(1_000);
  }
  const { champion, crews } = view();
  assert.equal(crews.length, 1);
  assert.equal(crews[0]!.playerId, champion);
  assert.equal(crews[0]!.fans.length, 4);
});

test('spies: only captains see the colors, and the majority opens a word', () => {
  const players = ['Ana', 'Bia', 'Caio', 'Duda', 'Enzo', 'Fia'].map(join);
  play('spies', players);
  const view = (peer = screen) => peer.room.game as SpiesView;
  const peerOf = (id: string) => players.find((peer) => peer.room.you === id)!;
  const captain = peerOf(view().captains[0]);
  const [one, two] = view()
    .sides[0].filter((id) => id !== captain.room.you)
    .map(peerOf);
  assert.ok(view().words.every((word) => word.owner === null));
  assert.ok(view(one).words.every((word) => word.owner === null));
  const { words } = view(captain);
  const count = (owner: unknown) => words.filter((word) => word.owner === owner).length;
  assert.deepEqual([count(0), count(1), count('neutral'), count('bomb')], [6, 5, 4, 1]);
  const clue = (text: string) =>
    captain.say({ type: 'game.action', action: { type: 'clue', text, count: 2 } });
  assert.equal(clue(`o ${words[0]!.text}`), 'clue_reveals_word');
  assert.equal(clue('xyz'), null);
  assert.equal(view().phase, 'guessing');
  const vote = (peer: FakePeer, option: number) =>
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: view().step, option },
    });
  const right = words.findIndex((word) => word.owner === 0);
  vote(captain, right);
  assert.equal(view().votes.length, 0);
  vote(one!, right);
  vote(two!, 16);
  assert.equal(view().words[right]!.opened, false);
  vote(two!, right);
  assert.equal(view().words[right]!.owner, 0);
  assert.deepEqual(view().left, [5, 5]);
  assert.equal(view().tries, 1);
  // A bomba entrega a rodada ao outro time.
  const bomb = words.findIndex((word) => word.owner === 'bomb');
  vote(one!, bomb);
  vote(two!, bomb);
  assert.equal(view().phase, 'reveal');
  assert.equal(view().winner, 1);
  assert.ok(view().words.every((word) => word.owner !== null));
});

test('spies: every side has at least a captain and a guesser', () => {
  const players = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  players[0]!.say({ type: 'host.option', key: 'teams', value: true });
  for (const peer of players.slice(0, 3)) peer.say({ type: 'team', team: 0 });
  players[3]!.say({ type: 'team', team: 1 });
  play('spies', players);
  assert.ok((screen.room.game as SpiesView).sides.every((side) => side.length === 2));
});

test('ship: orders are private, the owner of the piece carries them out, and mistakes hurt', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('ship', players);
  const view = (peer = screen) => peer.room.game as ShipView;
  assert.equal(view().order, null);
  assert.deepEqual(view().controls, []);
  const obey = () => {
    for (const asker of players) {
      const order = view(asker).order;
      if (!order || view().phase !== 'playing') continue;
      const owner = players.find((peer) =>
        view(peer).controls.some((control) => control.name === order.name),
      )!;
      const index = view(owner).controls.findIndex((control) => control.name === order.name);
      owner.say({
        type: 'game.action',
        action: { type: 'choose', round: view().round, option: index * 10 + (order.value ?? 0) },
      });
    }
    mock.timers.tick(500);
  };
  obey();
  assert.equal(view().completed, 3);
  assert.equal(view().hull, 100);
  while (view().phase === 'playing') obey();
  assert.equal(view().won, true);
  // Sem ninguém cumprir nada, as ordens vencem até a nave cair.
  while (screen.room.game && view().won !== false) mock.timers.tick(1_000);
  assert.equal(view().hull, 0);
});

test('the party gives one award to each player and goes back to the lobby', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  ana.say({ type: 'host.awards' });
  assert.equal(screen.room.phase, 'lobby');
  play('math', [ana, bia]);
  for (let second = 0; second < 600 && screen.room.game; second++) mock.timers.tick(1_000);
  bia.say({ type: 'host.awards' });
  assert.equal(screen.room.phase, 'results');
  ana.say({ type: 'host.awards' });
  assert.equal(screen.room.phase, 'awards');
  assert.deepEqual(
    screen.room.awards!.map((award) => award.playerId),
    ['p1', 'p2'],
  );
  mock.timers.tick(TIMES.awards);
  assert.equal(screen.room.phase, 'lobby');
  assert.equal(screen.room.awards, null);
});

test('awards follow what each one did, without repeating a winner', () => {
  const tally = new Tally();
  tally.add('a', 'gamesWon', 2);
  tally.add('b', 'gamesWon', 1);
  tally.add('a', 'fooled', 5);
  tally.add('b', 'fooled', 3);
  tally.add('c', 'falseStarts', 2);
  for (let index = 0; index < 5; index++) {
    tally.add('a', 'right', 1, 1);
    tally.add('b', 'right', index % 2, 1);
    tally.add('d', 'right', 0, 1);
  }
  assert.deepEqual(
    giveAwards(['a', 'b', 'c', 'd'], tally, (id) => id),
    [
      { playerId: 'a', kind: 'champion' },
      { playerId: 'b', kind: 'spirit' },
      { playerId: 'c', kind: 'hasty' },
      { playerId: 'd', kind: 'unlucky' },
    ],
  );
});

test('escape: each clue is on one device, and the clues together open every lock', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('escape', players);
  const view = (peer: FakePeer) => peer.room.game as EscapeView;
  const solve = ({ lock }: EscapeView, clues: readonly EscapeClue[]): number[] => {
    const find = <K extends EscapeClue['kind']>(kind: K) =>
      clues.filter((clue): clue is Extract<EscapeClue, { kind: K }> => clue.kind === kind);
    switch (lock.kind) {
      case 'code': {
        const values = [find('digit')[0]!.value];
        for (const { delta } of find('step').sort((a, b) => a.position - b.position))
          values.push(values.at(-1)! + delta);
        return values;
      }
      case 'order': {
        const order = [find('first')[0]!.symbol];
        while (order.length < 4)
          order.push(find('after').find((clue) => clue.previous === order.at(-1))!.symbol);
        return order.map((symbol) => lock.symbols.indexOf(symbol));
      }
      case 'doors': {
        const left = lock.doors.filter(
          (door) =>
            !find('notInk').some((clue) => clue.ink === door.ink) &&
            !find('notSymbol').some((clue) => clue.symbol === door.symbol),
        );
        assert.equal(left.length, 1);
        return [lock.doors.indexOf(left[0]!)];
      }
      case 'sum': {
        const total = find('worth').reduce((sum, clue) => sum + clue.value, 0);
        assert.equal(find('worth').length, 3);
        return [Math.floor(total / 10), total % 10];
      }
    }
  };
  const [ana, bia] = players as [FakePeer, FakePeer];
  const before = view(screen).remainingMs!;
  const wrong = [9, 9, 9, 9].slice(0, 1);
  bia.say({ type: 'game.action', action: { type: 'combo', round: view(bia).step, values: wrong } });
  if (view(screen).opened === 0) assert.equal(view(screen).remainingMs, before - 15_000);
  for (let lock = view(screen).opened; lock < 4; lock++) {
    assert.deepEqual(view(screen).clues, []);
    const clues = players.flatMap((peer) => view(peer).clues);
    assert.equal(new Set(clues.map((clue) => JSON.stringify(clue))).size, clues.length);
    const values = solve(view(ana), clues);
    ana.say({ type: 'game.action', action: { type: 'combo', round: view(ana).step, values } });
    assert.equal(view(screen).opened, lock + 1);
  }
  assert.equal(view(screen).won, true);
});

test('escape: the clues of a dropped player go to the others', () => {
  const players = ['Ana', 'Bia'].map(join) as [FakePeer, FakePeer];
  play('escape', players);
  const clues = (peer: FakePeer) => (peer.room.game as EscapeView).clues.length;
  const total = clues(players[0]) + clues(players[1]);
  players[1].drop();
  assert.equal(clues(players[0]), total);
});

test('house questions: only the host writes and reads them, and the screen keeps them', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join) as [FakePeer, FakePeer, FakePeer];
  const [ana, bia] = players;
  const question = (index: number) => ({
    question: `Pergunta ${index}?`,
    right: `Certa ${index}`,
    wrong: ['Errada A', 'Errada B', 'Errada C'] as const,
  });
  bia.say({ type: 'host.addQuestion', question: question(0) });
  assert.equal(screen.room.houseCount, 0);
  assert.equal(
    ana.say({ type: 'host.addQuestion', question: { ...question(0), right: 'errada a!' } }),
    'answers_repeat',
  );
  for (const index of [0, 1, 2]) ana.say({ type: 'host.addQuestion', question: question(index) });
  assert.equal(ana.room.house?.length, 3);
  assert.equal(bia.room.house, null);
  assert.equal(screen.room.house, null);
  const saved = screen.log.findLast((item) => item.type === 'house')!;
  assert.equal(saved.type === 'house' && saved.questions.length, 3);

  // Outra festa no mesmo painel começa com elas.
  const other = new FakePeer(hub);
  other.say({ type: 'screen.create', house: [question(0)] });
  assert.equal(other.room.houseCount, 1);

  play('house', players);
  const game = screen.room.game as ChoiceView;
  assert.equal(game.gameId, 'house');
  assert.equal(game.rounds, 3);
  // O dono sabe as respostas: só apresenta.
  assert.deepEqual(game.players, ['p2', 'p3']);
  ana.say({ type: 'host.lobby' });

  // Sem perguntas suficientes, o voto não vale.
  ana.say({ type: 'host.removeQuestion', index: 0 });
  for (const player of players) player.say({ type: 'vote', choice: 'house' });
  assert.equal(screen.room.leadingVote, null);
});

for (const count of [2, 4, 8, 12])
  test(`dominoes with ${count}: tiles always match, hands are secret, and someone wins`, () => {
    const players = Array.from({ length: count }, (_, index) => join(`P${index}`));
    play('domino', players);
    const view = (peer = screen) => peer.room.game as DominoView;
    assert.deepEqual(view().yourHand, []);
    for (let turn = 0; turn < 60 && view().phase === 'playing'; turn++) {
      const peer = players.find((item) => item.room.you === view().turn)!;
      const { yourHand, step } = view(peer);
      const index = yourHand.findIndex((tile) => tile.left || tile.right);
      // Quem não pode jogar compra ou passa sozinho: a vez só chega a quem tem peça.
      assert.ok(index >= 0);
      const bad = yourHand.findIndex((tile) => !tile.right);
      const choose = (option: number) =>
        peer.say({ type: 'game.action', action: { type: 'choose', round: step, option } });
      if (bad >= 0) choose(bad * 2 + 1);
      assert.equal(view().step, step);
      choose(index * 2 + (yourHand[index]!.left ? 0 : 1));
      const { chain } = view();
      chain.slice(1).forEach((tile, i) => assert.equal(tile.a, chain[i]!.b));
    }
    assert.equal(view().phase, 'reveal');
    assert.ok(view().winner);
  });

test('race: whoever repeats a number moves less, and the picks stay secret', () => {
  const moves = raceMoves(
    new Map([
      ['a', 6],
      ['b', 6],
      ['c', 6],
      ['d', 2],
      ['e', 1],
      ['f', 1],
    ]),
  );
  assert.deepEqual([...moves.values()], [4, 4, 4, 2, 0, 0]);
  const players = ['Ana', 'Bia'].map(join);
  play('race', players);
  const view = (peer = screen) => peer.room.game as RaceView;
  const choose = (peer: FakePeer, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round: view().step, option } });
  choose(players[0]!, 5);
  assert.deepEqual(view().chosen, ['p1']);
  assert.deepEqual(view().picks, []);
  assert.equal(view(players[1]).yourPick, null);
  choose(players[1]!, 5);
  assert.equal(view().phase, 'moving');
  assert.equal(view().frames.length, 3);
  assert.ok(view().frames[1]!.every(({ cell }) => cell === 4));
  for (let turn = 0; turn < 200 && view().phase !== 'reveal'; turn++) {
    if (view().phase === 'choosing') players.forEach((peer, index) => choose(peer, 6 - index));
    mock.timers.tick(1_000);
  }
  assert.ok(view().winners.length);
  assert.ok(view().frames[0]!.some(({ cell }) => cell === 27));
});

test('sumo: plans are secret, everyone moves together, and the ring ends the round', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('sumo', players);
  const view = () => screen.room.game as SumoView;
  const plan = (peer: FakePeer, values: number[]) =>
    peer.say({ type: 'game.action', action: { type: 'combo', round: view().step, values } });
  // Plano com passo inválido não conta.
  plan(players[0]!, [0, 1, 7]);
  assert.deepEqual(view().planned, []);
  // Três passos para cima derrubam qualquer um que comece a até duas casas da borda.
  for (let turn = 0; turn < 200 && view().phase !== 'reveal'; turn++) {
    if (view().phase === 'planning') {
      for (const peer of players) if (view().alive.includes(peer.room.you!)) plan(peer, [0, 0, 0]);
      assert.equal(view().frames.length, 5);
      for (const frame of view().frames) {
        const cells = frame.flatMap(({ cell }) => (cell === null ? [] : [cell]));
        assert.equal(new Set(cells).size, cells.length);
      }
    }
    mock.timers.tick(1_000);
  }
  assert.equal(view().phase, 'reveal');
  assert.ok(view().winners.length);
});

test('sea battle: ships never touch each other', () => {
  for (let count = 0; count < 200; count++) {
    const ships = placeShips(Math.random);
    assert.deepEqual(
      ships.map((ship) => ship.length),
      [4, 3, 2, 2],
    );
    ships.forEach((ship, index) => {
      for (const other of ships.slice(index + 1).flat())
        for (const cell of ship) {
          const across = Math.abs((cell % 8) - (other % 8));
          const down = Math.abs(Math.floor(cell / 8) - Math.floor(other / 8));
          assert.ok(across > 1 || down > 1);
        }
    });
  }
});

test('sea battle: each team only sees its own ships, and sinking them all wins', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('fleet', players);
  const view = (peer = screen) => peer.room.game as FleetView;
  assert.ok(view().seas.every((sea) => sea.ships.length === 0 && sea.left === 4));
  const { sides } = view();
  const peersOf = (team: 0 | 1) => players.filter((peer) => sides[team].includes(peer.room.you!));
  const [attackers, defenders] = [peersOf(0), peersOf(1)];
  assert.equal(view(attackers[0]).seas[1].ships.length, 0);
  const targets = view(defenders[0]).seas[1].ships.flatMap((ship) => ship.cells);
  assert.equal(targets.length, 11);
  const shots = (team: FakePeer[]) => team.reduce((total, peer) => total + view(peer).yourShots, 0);
  assert.equal(shots(attackers), shots(defenders));
  for (let turn = 0; turn < 200 && view().phase !== 'reveal'; turn++) {
    if (view().phase === 'aiming')
      for (const peer of attackers.filter((item) => !view().ready.includes(item.room.you!)))
        for (let shot = 0; shot < view(peer).yourShots; shot++)
          peer.say({
            type: 'game.action',
            action: { type: 'choose', round: view().step, option: targets.shift() ?? 0 },
          });
    assert.deepEqual(view().aims, []);
    mock.timers.tick(1_000);
  }
  assert.equal(view().phase, 'reveal');
  assert.equal(view().winner, 0);
});

const say = (peer: FakePeer, round: number, option: number) =>
  peer.say({ type: 'game.action', action: { type: 'choose', round, option } });

test('tycoon: lots are bought and pay rent, and money stays secret until the end', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('tycoon', players);
  const view = (peer = screen) => peer.room.game as TycoonView;
  assert.equal(view().yourMoney, null);
  assert.deepEqual(view().yourSteps, []);
  for (let turn = 0; turn < 400 && view().phase !== 'reveal'; turn++) {
    for (const peer of players)
      if (['choosing', 'buying'].includes(view().phase)) say(peer, view().step, 1);
    if (view().phase !== 'reveal') assert.deepEqual(view().fortunes, []);
    assert.ok(players.every((peer) => view(peer).yourMoney! >= 0));
    mock.timers.tick(1_000);
  }
  assert.equal(view().phase, 'reveal');
  assert.ok(view().cells.some((cell) => cell.owner));
  assert.equal(view().fortunes.length, 3);
  const [best] = view().fortunes;
  assert.ok(view().fortunes.every(({ worth }) => worth <= best!.worth));
});

test('auction: equal bids cancel each other, and every clue is true', () => {
  assert.equal(
    auctionWinner(
      new Map([
        ['a', 50],
        ['b', 50],
        ['c', 20],
        ['d', 5],
      ]),
    ),
    'c',
  );
  assert.equal(
    auctionWinner(
      new Map([
        ['a', 50],
        ['b', 50],
        ['c', 0],
      ]),
    ),
    null,
  );
  for (let count = 0; count < 2_000; count++) {
    const value = 5 * Math.floor(Math.random() * 21);
    const clue = clueFor(value, Math.random);
    if (clue.kind === 'between') assert.ok(clue.low <= value && value <= clue.high);
    else if (clue.kind === 'over') assert.ok(value > clue.value);
    else assert.ok(value < clue.value);
  }
});

test('auction: bids are secret, limited by the money, and the winner pays', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('auction', players);
  const view = (peer = screen) => peer.room.game as AuctionView;
  assert.equal(view().yourClue, null);
  say(players[0]!, 1, 105);
  say(players[0]!, 1, 33);
  assert.deepEqual(view().ready, []);
  say(players[0]!, 1, 40);
  assert.deepEqual(view().ready, ['p1']);
  assert.equal(view().result, null);
  assert.equal(view(players[1]).yourBid, null);
  say(players[1]!, 1, 40);
  say(players[2]!, 1, 10);
  assert.equal(view().result!.winner, 'p3');
  assert.deepEqual(
    view().purses.map(({ money }) => money),
    [110, 110, 90],
  );
});

test('detective: visits only reveal innocent cards, and a right accusation closes the case', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('detective', players);
  const view = (peer = screen) => peer.room.game as DetectiveView;
  assert.deepEqual(view().yourKnown, []);
  const known = new Set<number>();
  const accuse = (peer: FakePeer, values: number[]) =>
    peer.say({ type: 'game.action', action: { type: 'combo', round: view().step, values } });
  // Uma acusação com carta já descartada está errada: quem erra não acusa de novo.
  const innocent = view(players[2]).yourKnown[0]!;
  accuse(
    players[2]!,
    [0, 1, 2].map((kind) => (Math.floor(innocent / 6) === kind ? innocent % 6 : 0)),
  );
  for (let turn = 0; turn < 400 && view().phase !== 'reveal'; turn++) {
    if (view().phase === 'choosing') {
      for (const peer of players) for (const card of view(peer).yourKnown) known.add(card);
      const { visit, step } = view();
      const left = Array.from({ length: 18 }, (_, card) => card).filter((card) => !known.has(card));
      if (left.length === 3)
        accuse(
          players[0]!,
          left.map((card) => card % 6),
        );
      players.forEach((peer, index) => say(peer, step, (visit + index * 2) % 6));
      assert.equal(view().solution, null);
    }
    mock.timers.tick(1_000);
  }
  assert.equal(view().phase, 'reveal');
  assert.deepEqual(view().wrong, ['p3']);
  assert.ok(view().solution!.every((card) => !known.has(card)));
  if (known.size === 15) assert.deepEqual(view().winners, ['p1']);
});

test('treasure: the clues only fit one place, whatever the number of players', () => {
  for (const count of [2, 3, 5, 8, 12])
    for (let turn = 0; turn < 40; turn++) {
      const island = buildIsland(count, Math.random);
      assert.deepEqual(candidates(island.facts, island), [island.treasure]);
      assert.ok(island.facts.length >= count);
    }
});

test('treasure: the clues are split between the devices, and the group digs together', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  play('treasure', players);
  const view = (peer = screen) => peer.room.game as TreasureView;
  assert.deepEqual(view().yourFacts, []);
  assert.equal(view().treasure, null);
  const facts = players.flatMap((peer) => view(peer).yourFacts);
  const { terrain, landmarks } = view();
  const [treasure] = candidates(facts, { terrain, landmarks });
  const miss = terrain.findIndex((kind, cell) => kind !== 3 && cell !== treasure);
  for (const peer of players) say(peer, view().step, miss);
  assert.deepEqual(view().dug, [miss]);
  assert.equal(view().shovels, 2);
  const { step } = view();
  for (const peer of players) say(peer, step, treasure!);
  assert.equal(view().phase, 'reveal');
  assert.equal(view().won, true);
  assert.equal(view().treasure, treasure);
});

test('sala sem painel: o dono cria, joga e os aparelhos recebem o que ficaria nele', () => {
  const host = new FakePeer(hub);
  assert.equal(host.say({ type: 'room.create', name: 'Ana', avatar: 'fox', language: 'en' }), null);
  const guests = ['Bia', 'Caio'].map((name) => {
    const peer = new FakePeer(hub);
    assert.equal(peer.say({ type: 'player.join', code: host.code, name, avatar: 'fox' }), null);
    return peer;
  });
  const all = [host, ...guests];
  assert.equal(host.room.hasScreen, false);
  assert.equal(host.room.language, 'en');
  assert.equal(host.room.players[0]!.host, true);

  for (const peer of all) peer.say({ type: 'vote', choice: 'draw' });
  for (const step of ['guide', 'playing']) {
    for (const peer of all) peer.say({ type: 'ready', ready: true });
    assert.equal(host.room.phase, step);
  }
  const game = host.room.game!;
  assert.equal(game.id, 'draw');
  const artist = all.find((peer) => peer.room.you === (game as DrawView).artistId)!;
  const others = all.filter((peer) => peer !== artist);
  const stroke = { color: 0, wide: false, points: [1, 1, 9, 9] };
  artist.say({ type: 'game.action', action: { type: 'choose', round: 1, option: 0 } });
  artist.say({ type: 'game.action', action: { type: 'stroke', round: 1, isNew: true, stroke } });
  assert.notEqual(artist.log.at(-1)!.type, 'stroke');
  for (const peer of others) {
    assert.equal(peer.log.at(-1)!.type, 'stroke');
    assert.equal((peer.room.game as DrawView).word, null);
  }
  others[0]!.say({ type: 'react', reaction: REACTIONS[0]! });
  assert.equal(artist.log.at(-1)!.type, 'reaction');

  // Um painel que entra devolve os aparelhos ao papel de controle.
  const panel = new FakePeer(hub);
  assert.equal(panel.say({ type: 'screen.join', code: host.code }), null);
  assert.equal(host.room.hasScreen, true);
  assert.deepEqual((others[0]!.room.game as DrawView).strokes, []);
  assert.deepEqual((panel.room.game as DrawView).strokes, [stroke]);
});

test('chefão: sem painel, a cor do ataque aparece nos aparelhos', () => {
  const host = new FakePeer(hub);
  host.say({ type: 'room.create', name: 'Ana', avatar: 'fox' });
  host.say({ type: 'vote', choice: 'boss' });
  host.say({ type: 'ready', ready: true });
  host.say({ type: 'ready', ready: true });
  while (host.room.game!.phase !== 'defending') mock.timers.tick(1_000);
  assert.notEqual((host.room.game as BossView).attackColor, null);
});

test('quips: everyone votes for someone else, and the favorite earns more', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  const [ana, bia, caio] = players as [FakePeer, FakePeer, FakePeer];
  play('quips', players);
  act(ana, { type: 'lie', text: 'Pão de ontem' });
  assert.ok(!JSON.stringify([bia.room, screen.room]).includes('ontem'));
  act(bia, { type: 'lie', text: 'Tio do pavê' });
  act(caio, { type: 'lie', text: 'Nada' });
  const { options, phase } = gameOf(screen, 'quips');
  assert.equal(phase, 'voting');
  assert.deepEqual([...options].sort(), ['Nada', 'Pão de ontem', 'Tio do pavê']);
  const choose = (player: FakePeer, text: string) =>
    act(player, { type: 'choose', round: 1, option: options.indexOf(text) });
  choose(ana, 'Pão de ontem');
  assert.equal(gameOf(ana, 'quips').yourChoice, null, 'nobody votes for their own');
  choose(ana, 'Tio do pavê');
  choose(caio, 'Tio do pavê');
  choose(bia, 'Nada');
  const { result } = gameOf(screen, 'quips');
  assert.deepEqual(result!.right, [options.indexOf('Tio do pavê')]);
  assert.deepEqual(
    result!.entries.map(({ playerId, points }) => [playerId, points]),
    [
      [bia.room.you, 200],
      [caio.room.you, 50],
      [ana.room.you, 0],
    ],
  );
});

test('stop: drafts stay private, the first one hurries the rest, and the group judges', () => {
  const players = ['Ana', 'Bia', 'Caio'].map(join);
  const [ana, bia, caio] = players as [FakePeer, FakePeer, FakePeer];
  play('stop', players);
  const { letter } = gameOf(screen, 'stop');
  const other = letter === 'Z' ? 'Y' : 'Z';
  const answer = (player: FakePeer, words: string[], stop: boolean) =>
    act(player, { type: 'answers', round: 1, values: words, stop });
  answer(bia, [`${letter}ato`, `${letter}elo`, '', `${other}ebra`, ''], false);
  assert.ok(!JSON.stringify([ana.room, screen.room]).includes('ato'));
  assert.equal(gameOf(bia, 'stop').yourAnswers.length, 0, 'a draft is not sent back');
  answer(
    ana,
    [`${letter}ato`, `${letter}ola`, `${letter}ipa`, `${other}ulu`, `${letter}una`],
    true,
  );
  assert.equal(gameOf(screen, 'stop').stopperId, null, 'every answer needs the letter');
  answer(
    ana,
    [`${letter}áto`, `${letter}ola`, `${letter}ipa`, `${letter}ulu`, `${letter}una`],
    true,
  );
  assert.equal(gameOf(screen, 'stop').stopperId, ana.room.you);
  mock.timers.tick(6_100);
  const review = gameOf(screen, 'stop');
  assert.equal(review.phase, 'reviewing');
  const indexOf = (text: string) => review.entries.findIndex((entry) => entry.text === text);
  assert.equal(review.entries[indexOf(`${letter}ato`)]?.authors.length ?? 2, 2);
  assert.equal(review.entries[indexOf(`${other}ebra`)]!.valid, false);
  const reject = (player: FakePeer, text: string) =>
    act(player, { type: 'choose', round: 1, option: indexOf(text) });
  reject(ana, `${letter}ola`);
  reject(bia, `${letter}ola`);
  assert.equal(
    gameOf(screen, 'stop').entries[indexOf(`${letter}ola`)]!.valid,
    true,
    'half is not enough',
  );
  reject(caio, `${letter}ola`);
  assert.equal(gameOf(screen, 'stop').entries[indexOf(`${letter}ola`)]!.valid, false);
  for (const player of players) act(player, { type: 'seen' });
  const scores = new Map(
    gameOf(screen, 'stop').scores!.map(({ playerId, points }) => [playerId, points]),
  );
  // Ana: uma repetida e três sozinhas no tema. Bia: a repetida e a única que sobrou no segundo tema.
  assert.deepEqual(
    [ana, bia, caio].map((player) => scores.get(player.room.you!)),
    [20 + 3 * 60, 20 + 60, 0],
  );
});

test('groups: every board has one answer, and only the owner sees the groups found', () => {
  for (const language of LANGUAGES) {
    const bank = GROUP_SETS[language];
    for (const { name, words } of bank) {
      assert.ok(words.length >= 6, name);
      assert.equal(new Set(words).size, words.length, name);
    }
    for (let index = 0; index < 100; index++) {
      const { words, names } = createGroups(bank, Math.random);
      assert.equal(new Set(words).size, 16);
      assert.ok(
        hasOneAnswer(
          words,
          names.map((name) => bank.find((set) => set.name === name)!),
        ),
      );
    }
  }
  const players = ['Ana', 'Bia'].map(join);
  const [ana, bia] = players as [FakePeer, FakePeer];
  play('groups', players);
  const { words } = gameOf(screen, 'groups');
  const sets = GROUP_SETS.pt;
  /** Confere pelo banco, como quem joga. */
  const solve = (): number[][] => {
    const cellsOf = (set: (typeof sets)[number]) =>
      words.flatMap((word, cell) => (set.words.includes(word) ? [cell] : []));
    const useful = sets.map(cellsOf).filter((cells) => cells.length >= 4);
    const search = (left: number[], from: number): number[][] | null => {
      if (!left.length) return [];
      for (let index = from; index < useful.length; index++) {
        const cells = useful[index]!.filter((cell) => left.includes(cell));
        const pick = (start: number, chosen: number[]): number[][] | null => {
          if (chosen.length === 4) {
            const rest = search(
              left.filter((cell) => !chosen.includes(cell)),
              index + 1,
            );
            return rest && [chosen, ...rest];
          }
          for (let i = start; i < cells.length; i++) {
            const found = pick(i + 1, [...chosen, cells[i]!]);
            if (found) return found;
          }
          return null;
        };
        const found = pick(0, []);
        if (found) return found;
      }
      return null;
    };
    return search([...words.keys()], 0)!;
  };
  const answer = solve();
  const send = (player: FakePeer, values: number[]) =>
    act(player, { type: 'cells', round: 1, values });
  send(bia, [...answer[0]!.slice(1), answer[1]![0]!]);
  assert.equal(gameOf(bia, 'groups').yourLast, 'near');
  assert.equal(gameOf(bia, 'groups').yourTries.length, 1);
  assert.deepEqual(gameOf(ana, 'groups').yourTries, []);
  send(ana, answer[0]!);
  assert.equal(gameOf(ana, 'groups').yourFound.length, 1);
  assert.equal(gameOf(bia, 'groups').yourFound.length, 0);
  assert.equal(gameOf(screen, 'groups').solution, null);
  send(ana, answer[1]!);
  send(ana, answer[2]!);
  assert.equal(gameOf(ana, 'groups').yourFound.length, 4, 'the last group comes for free');
  for (const cell of [1, 2, 3]) send(bia, [...answer[0]!.slice(1), answer[1]![cell]!]);
  const { phase, boards, solution } = gameOf(screen, 'groups');
  assert.equal(phase, 'reveal', 'without lives, the round is over');
  assert.equal(solution!.length, 4);
  assert.deepEqual(
    boards.map(({ points }) => points),
    [210, 0],
  );
});

test('queens: every board has one answer, and only the right one counts', () => {
  for (const size of [6, 7, 8])
    for (let index = 0; index < 30; index++) {
      const { regions, solution } = createQueens(size, Math.random);
      const found = solveQueens(size, regions);
      assert.deepEqual(
        found.map((columns) => columns.map((column, row) => row * size + column)),
        [solution],
      );
    }
  const players = ['Ana', 'Bia'].map(join);
  const [ana, bia] = players as [FakePeer, FakePeer];
  play('queens', players);
  const { size, regions, solution } = gameOf(ana, 'queens');
  assert.equal(solution, null);
  const right = solveQueens(size, regions)[0]!.map((column, row) => row * size + column);
  act(bia, { type: 'cells', round: 1, values: [0, 1, 2] });
  assert.deepEqual(gameOf(ana, 'queens').yourCells, [], 'the cells of others stay hidden');
  assert.equal(gameOf(ana, 'queens').boards[1]!.count, 3);
  act(ana, { type: 'cells', round: 1, values: [...right].reverse() });
  assert.ok(gameOf(screen, 'queens').boards[0]!.timeMs !== null);
  act(bia, { type: 'cells', round: 1, values: right });
  const { phase, boards } = gameOf(screen, 'queens');
  assert.equal(phase, 'reveal');
  assert.deepEqual(
    boards.map(({ points }) => points),
    [150, 125],
  );
});

test('taboo: the word reaches only the speaker and the rivals', () => {
  for (const language of LANGUAGES)
    for (const card of TABOO_CARDS)
      assert.equal(new Set([card[language].word, ...card[language].forbidden]).size, 5);
  const players = crowd(4);
  play('taboo', players);
  const { sides, speakerId, step } = gameOf(screen, 'taboo');
  const peerOf = (id: string) => players.find((player) => player.room.you === id)!;
  const speaker = peerOf(speakerId);
  const guesser = peerOf(sides[0].find((id) => id !== speakerId)!);
  const rival = peerOf(sides[1][0]!);
  assert.equal(gameOf(speaker, 'taboo').card, null, 'nobody sees it before the clock starts');
  act(guesser, { type: 'seen' });
  assert.equal(gameOf(screen, 'taboo').phase, 'ready');
  act(speaker, { type: 'seen' });
  const { card } = gameOf(speaker, 'taboo');
  assert.deepEqual(gameOf(rival, 'taboo').card, card);
  for (const peer of [guesser, screen]) assert.equal(gameOf(peer, 'taboo').card, null);
  const press = (peer: FakePeer, round: number, option: number) =>
    act(peer, { type: 'choose', round, option });
  press(guesser, step, 0);
  press(rival, step, 0);
  assert.equal(gameOf(screen, 'taboo').log.length, 0);
  press(speaker, step, 0);
  press(speaker, step, 0);
  press(rival, step + 1, 2);
  press(speaker, step + 2, 1);
  const { hits, log } = gameOf(screen, 'taboo');
  assert.deepEqual(hits, [1, 0]);
  assert.deepEqual(
    log.map(({ result }) => result),
    ['right', 'broken', 'skipped'],
  );
  assert.equal(log[0]!.word, card!.word);
  mock.timers.tick(60_100);
  mock.timers.tick(9_100);
  assert.equal(gameOf(screen, 'taboo').turn, 1);
});

test('suns: every board has one answer', () => {
  const started = performance.now();
  let given = 0;
  for (const signs of [14, 11, 8])
    for (let index = 0; index < 20; index++) {
      const puzzle = createSuns(signs, Math.random);
      assert.deepEqual(solveSuns(puzzle.given, puzzle.signs), [puzzle.solution]);
      assert.ok(isSunsSolved(puzzle.solution, puzzle));
      given += puzzle.given.filter(Boolean).length;
    }
  assert.ok(given / 60 < 14, 'most cells start empty');
  assert.ok((performance.now() - started) / 60 < 50, 'a board must not hold the server');

  const players = ['Ana', 'Bia'].map(join);
  const [ana, bia] = players as [FakePeer, FakePeer];
  play('suns', players);
  const game = gameOf(ana, 'suns');
  const [right] = solveSuns(game.given, game.signs) as [number[]];
  act(ana, { type: 'cells', round: 1, values: right.map((value, cell) => (cell ? value : 0)) });
  act(ana, { type: 'cells', round: 1, values: right.map(() => 3) });
  assert.equal(gameOf(screen, 'suns').boards[0]!.timeMs, null);
  act(bia, { type: 'cells', round: 1, values: right });
  act(ana, { type: 'cells', round: 1, values: right });
  assert.deepEqual(
    gameOf(screen, 'suns').boards.map(({ points }) => points),
    [125, 150],
  );
});

test('path: any line through every cell and the numbers in order counts', () => {
  for (const [size, count] of [
    [5, 6],
    [6, 8],
    [7, 10],
  ] as const)
    for (let index = 0; index < 100; index++) {
      const puzzle = createPath(size, count, Math.random);
      assert.ok(isPathSolved(puzzle.solution, puzzle));
      assert.equal(new Set(puzzle.numbers).size, count);
      assert.ok(!isPathSolved([...puzzle.solution].reverse(), puzzle));
      assert.ok(!isPathSolved(puzzle.solution.slice(0, -1), puzzle));
    }
  // Outro caminho, diferente do sorteado, também vale.
  const other = { size: 2, numbers: [0, 2], solution: [] };
  assert.ok(isPathSolved([0, 1, 3, 2], other));
  assert.ok(!isPathSolved([0, 3, 1, 2], other), 'no diagonals');

  const players = ['Ana', 'Bia'].map(join);
  play('path', players);
  act(players[0]!, { type: 'cells', round: 1, values: [gameOf(screen, 'path').numbers[0]!] });
  assert.equal(gameOf(screen, 'path').boards[0]!.count, 1);
  assert.deepEqual(gameOf(players[1]!, 'path').yourCells, []);
});

test('mimic and whoami: short cards, never repeated', () => {
  for (const bank of [MIMIC_CARDS, WHO_CARDS])
    for (const language of LANGUAGES) {
      const words = bank.map((card) => card[language]);
      assert.ok(words.every((word) => word && word.length <= 34));
      assert.equal(new Set(words).size, words.length);
    }
});

for (const id of ['mimic', 'whoami'] as const)
  test(`${id}: who sees the card and who judges`, () => {
    const players = crowd(4);
    play(id, players);
    const view = (peer: FakePeer) => gameOf(peer, id);
    const { sides, speakerId, step } = view(screen);
    const peerOf = (playerId: string) => players.find((player) => player.room.you === playerId)!;
    const speaker = peerOf(speakerId);
    const mate = peerOf(sides[0].find((playerId) => playerId !== speakerId)!);
    const rival = peerOf(sides[1][0]!);
    act(speaker, { type: 'seen' });
    const isMimic = id === 'mimic';
    assert.equal(view(speaker).card !== null, isMimic);
    assert.equal(view(mate).card !== null, !isMimic);
    assert.ok(view(rival).card);
    assert.equal(view(screen).card, null, 'the panel never shows it');
    const press = (peer: FakePeer, round: number, option: number) =>
      act(peer, { type: 'choose', round, option });
    press(isMimic ? mate : speaker, step, 0);
    press(rival, step, 0);
    assert.equal(view(screen).log.length, 0);
    press(isMimic ? speaker : mate, step, 0);
    press(rival, step + 1, 2);
    assert.deepEqual(
      view(screen).log.map(({ result }) => result),
      isMimic ? ['right', 'broken'] : ['right'],
    );
  });

test('shirts: secrets until the duel, makers do not vote and the winner stays', () => {
  const players = crowd(4);
  play('shirts', players);
  const view = (peer: FakePeer) => gameOf(peer, 'shirts');
  const stroke = (color: number) => ({ color, wide: false, points: [1, 2, 3, 4] });
  for (const step of [1, 2])
    for (const [color, player] of players.entries()) {
      act(player, { type: 'seen' });
      assert.ok(!view(screen).done.includes(player.room.you!), 'an empty drawing does not count');
      act(player, { type: 'stroke', round: step, isNew: true, stroke: stroke(color) });
      act(player, { type: 'seen' });
    }
  assert.equal(view(screen).phase, 'writing');
  assert.deepEqual(view(screen).strokes, []);

  for (const [index, player] of players.entries()) {
    act(player, { type: 'seen' });
    act(player, { type: 'lie', text: `frase ${index}` });
    assert.ok(!view(screen).done.includes(player.room.you!), 'there is room for more lines');
    assert.ok(!JSON.stringify(screen.room.game).includes('frase'));
    act(player, { type: 'seen' });
  }
  assert.equal(view(screen).hand, null);
  for (const [index, player] of players.entries()) {
    const { drawings, phrases } = view(player).hand!;
    assert.deepEqual([drawings.length, phrases.length], [3, 3]);
    assert.ok(!phrases.includes(`frase ${index}`), 'your own lines go to others');
    assert.ok(
      drawings.every(([first]) => first!.color !== index),
      'so do your drawings',
    );
    act(player, { type: 'shirt', drawing: 9, phrase: 0 });
    assert.ok(!view(screen).done.includes(player.room.you!));
    act(player, { type: 'shirt', drawing: 1, phrase: 2 });
  }

  let champion = '';
  for (const index of [1, 2, 3]) {
    const { duel } = view(screen);
    assert.deepEqual([duel!.index, duel!.count, duel!.voters.length], [index, 3, 2]);
    assert.ok(duel!.shirts.every(({ credits }) => credits === null));
    for (const player of players) {
      if (view(player).yourOption !== null) {
        act(player, { type: 'choose', round: index, option: view(player).yourOption! });
        assert.equal(view(player).yourChoice, null, 'makers do not vote');
      }
    }
    for (const player of players)
      if (view(player).yourOption === null)
        act(player, { type: 'choose', round: index, option: 1 });
    assert.equal(view(screen).phase, 'verdict');
    const { shirts, winner, votes } = view(screen).duel!;
    assert.deepEqual([winner, votes.map((ids) => ids.length)], [1, [0, 2]]);
    champion = shirts[1]!.credits!.playerId;
    mock.timers.tick(6_000);
  }
  assert.equal(view(screen).phase, 'reveal');
  const { shirt, entries } = view(screen).result!;
  assert.equal(shirt.credits!.playerId, champion);
  // Três duelos, mais o prêmio da campeã: tudo dividido entre quem fez parte.
  assert.equal(
    entries.reduce((sum, { points }) => sum + points, 0),
    3 * 100 + 200,
  );
  assert.ok(entries.find(({ playerId }) => playerId === champion)!.points >= 160);
});

test('shirts: nobody answering does not stall the match', () => {
  const players = crowd(3);
  play('shirts', players);
  act(players[0]!, {
    type: 'stroke',
    round: 1,
    isNew: true,
    stroke: { color: 0, wide: false, points: [1, 2] },
  });
  mock.timers.tick(75_100);
  mock.timers.tick(75_100);
  mock.timers.tick(60_100);
  assert.equal(gameOf(screen, 'shirts').phase, 'pairing');
  mock.timers.tick(60_100);
  assert.equal(gameOf(screen, 'shirts').phase, 'duel');
  mock.timers.tick(25_100);
  assert.equal(gameOf(screen, 'shirts').duel!.winner, 0);
});

test('telephone: albums change hands and end in likes', () => {
  const players = crowd(3);
  play('telephone', players);
  const view = (peer: FakePeer) => gameOf(peer, 'telephone');
  const stroke = { color: 0, wide: false, points: [1, 2, 3, 4] };
  assert.equal(view(screen).steps, 3, 'nobody gets the same album twice');
  players.forEach((player, index) => act(player, { type: 'lie', text: `frase ${index}` }));

  assert.equal(view(screen).step, 2);
  for (const [index, player] of players.entries()) {
    const { kind, text } = view(player).task!;
    assert.equal(kind, 'draw');
    assert.notEqual(text, `frase ${index}`);
    act(player, { type: 'seen' });
    assert.ok(!view(screen).done.includes(player.room.you!), 'an empty drawing does not count');
    if (index === 2) continue;
    act(player, { type: 'stroke', round: 2, isNew: true, stroke });
    act(player, { type: 'stroke', round: 2, isNew: false, stroke });
    act(player, { type: 'seen' });
  }
  assert.equal(view(screen).task, null, 'the panel does not see the tasks');
  // A última pessoa não desenhou: quem recebe o álbum dela desenha a mesma frase.
  mock.timers.tick(75_100);
  assert.deepEqual(players.map((player) => view(player).task!.kind).sort(), [
    'describe',
    'describe',
    'draw',
  ]);
  const describer = players.find((player) => view(player).task!.kind === 'describe')!;
  assert.equal(view(describer).task!.strokes[0]!.points.length, 8);
  for (const player of players) act(player, { type: 'lie', text: 'virou outra coisa' });
  mock.timers.tick(75_100);

  assert.equal(view(screen).phase, 'album');
  assert.equal(view(screen).album!.pages.length, 1);
  let liked = 0;
  for (let step = 0; step < 40 && screen.room.phase === 'playing'; step++) {
    const { phase, album } = view(screen);
    if (phase === 'album' && album!.isComplete) {
      for (const player of players) {
        const own = album!.pages.findIndex(({ playerId }) => playerId === player.room.you);
        const choose = (option: number) =>
          act(player, { type: 'choose', round: album!.index, option });
        if (own >= 0) choose(own);
        assert.equal(view(player).yourLike, null, 'no likes for yourself');
        choose(own === 0 ? 1 : 0);
        liked++;
      }
      assert.equal(view(screen).phase, 'reveal');
      const likes = view(screen).album!.pages.flatMap((page) => page.likes);
      assert.equal(likes.length, 3);
    }
    mock.timers.tick(5_000);
  }
  assert.ok(liked >= 6);
  const points = screen.room.results!.scores.reduce((sum, score) => sum + score.points, 0);
  assert.equal(points, liked * 50);
});

test('the scoreboard explains every point, and only of finished rounds', () => {
  const players = ['Ana', 'Bia'].map(join);
  play('conquest', players);
  while (screen.room.game) {
    const { rounds, points } = screen.room.match!;
    for (const { playerId, parts } of points) {
      const total = rounds
        .flat()
        .reduce((sum, e) => sum + (e.playerId === playerId ? e.points : 0), 0);
      assert.equal(
        parts.reduce((sum, part) => sum + part.points, 0),
        total,
      );
    }
    for (const peer of players) {
      const { step, challenge, targets } = peer.room.game as ConquestView;
      const option = challenge ? 0 : (targets[0] ?? 0);
      peer.say({ type: 'game.action', action: { type: 'choose', round: step, option } });
    }
    mock.timers.tick(1_000);
  }
  const { points, scores } = screen.room.results!;
  assert.ok(points.some(({ parts }) => parts.some(({ reason }) => reason === 'cells')));
  for (const { playerId, parts } of points)
    assert.equal(
      parts.reduce((sum, part) => sum + part.points, 0),
      scores.find((entry) => entry.playerId === playerId)!.points,
    );
});

test('chat: people and screens get it, latecomers get the history, and the host can turn it off', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  const texts = (peer: FakePeer) =>
    peer.log.flatMap((message) => (message.type === 'chat' ? [message.message.text] : []));
  mock.timers.tick(1_000);
  ana.say({ type: 'chat', text: 'oi' });
  // Rápido demais: some sem derrubar ninguém.
  ana.say({ type: 'chat', text: 'oi de novo' });
  bia.say({ type: 'chat', text: 'opa' });
  for (const peer of [screen, ana, bia]) assert.deepEqual(texts(peer), ['oi', 'opa']);
  const caio = join('Caio');
  const past = caio.log.find((message) => message.type === 'chats');
  assert.deepEqual(
    past?.messages.map(({ name, text }) => [name, text]),
    [
      ['Ana', 'oi'],
      ['Bia', 'opa'],
    ],
  );
  ana.say({ type: 'host.option', key: 'chat', value: false });
  mock.timers.tick(1_000);
  bia.say({ type: 'chat', text: 'alguém?' });
  assert.equal(texts(ana).length, 2);
});

test('results: the majority plays the same game again, and a tie follows the host', () => {
  const people = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  const [ana] = people;
  const finish = () => {
    for (let step = 0; step < 400 && ana!.room.phase === 'playing'; step++) mock.timers.tick(5_000);
    assert.equal(ana!.room.phase, 'results');
  };
  const vote = (choices: readonly boolean[]) =>
    people.forEach((peer, index) =>
      peer.say({ type: 'ready', ready: true, again: choices[index]! }),
    );
  play('guess', people);
  finish();
  ana!.say({ type: 'ready', ready: true, again: true });
  assert.equal(screen.room.players.filter((player) => player.again).length, 1);
  vote([false, true, true, true]);
  assert.equal(ana!.room.phase, 'playing');
  assert.equal(ana!.room.selectedGame, 'guess');
  finish();
  // O voto da partida anterior não fica.
  assert.ok(ana!.room.players.every((player) => !player.again));
  vote([true, true, false, false]);
  assert.equal(ana!.room.phase, 'playing');
  finish();
  vote([false, false, true, true]);
  assert.equal(ana!.room.phase, 'lobby');
});

test('a viewer sees what the screen sees, without counting as one', () => {
  const people = ['Ana', 'Bia'].map(join);
  play('memory', people);
  const viewer = new FakePeer(hub);
  assert.equal(viewer.say({ type: 'screen.watch', code: screen.code }), null);
  assert.equal(viewer.room.you, null);
  assert.deepEqual(viewer.room.game, screen.room.game);
  screen.drop();
  assert.equal(people[0]!.room.hasScreen, false);
  const states = viewer.log.length;
  people[0]!.say({ type: 'host.lobby' });
  assert.ok(viewer.log.length > states);
  // Não controla nada.
  viewer.say({ type: 'host.start' });
  assert.equal(people[0]!.room.phase, 'lobby');
  viewer.drop();
  const last = viewer.log.length;
  people[1]!.say({ type: 'ready', ready: true });
  assert.equal(viewer.log.length, last);
});

test('cave: leaving saves the gems, choices stay secret, and a repeated trap takes the rest', () => {
  const people = ['Ana', 'Bia', 'Caio'].map(join);
  const [ana, bia, caio] = people;
  play('cave', people);
  const view = (peer = screen) => peer.room.game as CaveView;
  const choose = (peer: FakePeer, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round: view().step, option } });
  // Todos seguem até haver o que salvar, ou a maldição.
  for (let step = 0; step < 30 && !view().bag && !view().cursed; step++) {
    for (const peer of people) choose(peer, 0);
    mock.timers.tick(3_600);
  }
  if (view().bag) {
    const { bag } = view();
    choose(ana!, 1);
    assert.deepEqual(view().decided, [ana!.room.you]);
    assert.equal(view(ana).yourChoice, 1);
    assert.equal(view(bia).yourChoice, null);
    choose(bia!, 0);
    choose(caio!, 0);
    assert.deepEqual(view().leavers, [ana!.room.you]);
    const saved = view().banks.find(({ playerId }) => playerId === ana!.room.you)!;
    assert.ok(saved.gems >= bag);
    mock.timers.tick(3_600);
  }
  // Quem não larga o tesouro sempre acaba amaldiçoado.
  for (let step = 0; step < 30 && view().phase === 'choosing'; step++) {
    choose(bia!, 0);
    choose(caio!, 0);
    mock.timers.tick(3_600);
  }
  assert.equal(view().phase, 'reveal');
  assert.equal(view().cursed, true);
  assert.equal(view().banks.find(({ playerId }) => playerId === bia!.room.you)!.gems, 0);
});

test('bridge: one side of each pair holds, a fall goes back, and waits run out', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('bridge', [ana, bia]);
  const view = (peer = screen) => peer.room.game as BridgeView;
  const walker = (peer: FakePeer) =>
    view().walkers.find(({ playerId }) => playerId === peer.room.you)!;
  const choose = (peer: FakePeer, option: number) =>
    peer.say({ type: 'game.action', action: { type: 'choose', round: view().step, option } });
  // Uma tenta em cima, a outra embaixo: exatamente uma passa.
  choose(ana, 0);
  assert.deepEqual(view().decided, [ana.room.you]);
  choose(bia, 1);
  assert.equal(view().phase, 'showing');
  assert.notEqual(walker(ana).fell, walker(bia).fell);
  const isTop = !walker(ana).fell;
  mock.timers.tick(2_600);
  const [ahead, behind] = isTop ? [ana, bia] : [bia, ana];
  assert.equal(walker(ahead).row, 0);
  assert.equal(walker(behind).row, -1);
  for (let wait = 0; wait < 3; wait++) {
    for (const peer of [ana, bia]) choose(peer, 2);
    mock.timers.tick(2_600);
  }
  choose(behind, 2);
  assert.deepEqual(view().decided, []);
  choose(behind, isTop ? 0 : 1);
  choose(ahead, 0);
  assert.equal(walker(behind).fell, false);
  assert.equal(walker(behind).row, 0);
});

test('unique: only numbers picked alone score, and the highest earns the bonus', () => {
  const people = ['Ana', 'Bia', 'Caio', 'Duda'].map(join);
  play('unique', people);
  const view = (peer = screen) => peer.room.game as UniqueView;
  assert.equal(view().max, 6);
  const picks = [6, 6, 4, 1];
  people.forEach((peer, index) => {
    if (index === 3) {
      assert.equal(view().picks, null);
      assert.equal(view().yourPick, null);
    }
    peer.say({
      type: 'game.action',
      action: { type: 'choose', round: view().round, option: picks[index]! },
    });
  });
  assert.deepEqual(
    view().picks?.map(({ number, points }) => [number, points]),
    [
      [6, 0],
      [4, 90],
      [1, 10],
    ],
  );
});

/** Posição a partir da notação FEN, sem os contadores do fim. */
function fromFen(board: string, castles: string, passant = -1): ChessPosition {
  const cells = [...board.replaceAll('/', '')].flatMap((char) =>
    Number(char) ? Array<number>(Number(char)).fill(0) : ['PNBRQKpnbrqk'.indexOf(char) + 1],
  );
  const rights = [...'KQkq'].reduce(
    (sum, char, bit) => sum + (castles.includes(char) ? 1 << bit : 0),
    0,
  );
  return { cells, castles: rights, passant };
}

test('chess: the number of positions matches the published tables', () => {
  const count = (position: ChessPosition, side: 0 | 1, depth: number): number => {
    const moves = legalMoves(position, side);
    if (depth === 1) return moves.length;
    return moves.reduce(
      (sum, move) => sum + count(movePiece(position, move), side ? 0 : 1, depth - 1),
      0,
    );
  };
  assert.deepEqual(
    [1, 2, 3].map((depth) => count(START, 0, depth)),
    [20, 400, 8_902],
  );
  // Posição cheia de roques, cravadas e en passant.
  const busy = fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R', 'KQkq');
  assert.deepEqual(
    [1, 2].map((depth) => count(busy, 0, depth)),
    [48, 2_039],
  );
  const endgame = fromFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8', '');
  assert.deepEqual(
    [1, 2, 3].map((depth) => count(endgame, 0, depth)),
    [14, 191, 2_812],
  );
});

test('chess: mate wins, stalemate and bare kings are draws', () => {
  const mate = fromFen('7k/6Q1/6K1/8/8/8/8/8', '');
  assert.equal(describeChess(mate, 1).result, 0);
  const stuck = fromFen('7k/5Q2/6K1/8/8/8/8/8', '');
  assert.equal(describeChess(stuck, 1).result, 'draw');
  assert.equal(describeChess(fromFen('7k/8/6K1/8/8/8/8/6N1', ''), 1).result, 'draw');
  assert.equal(describeChess(START, 0).result, null);
});

test('checkers: known counts, mandatory longest capture and flying kings', () => {
  const count = (cells: readonly number[], side: 0 | 1, depth: number): number => {
    const moves = checkersMoves(cells, side);
    if (depth === 1) return moves.length;
    return moves.reduce(
      (sum, move) => sum + count(moveChecker(cells, move), side ? 0 : 1, depth - 1),
      0,
    );
  };
  assert.deepEqual(
    [1, 2, 3, 4].map((depth) => count(CHECKERS_START, 0, depth)),
    [7, 49, 302, 1_469],
  );
  const board = (pieces: Record<number, number>) =>
    Array.from({ length: 64 }, (_, cell) => pieces[cell] ?? 0);
  // Da casa 56 dá para tomar duas em sequência. A peça da 58 só tomaria uma, e não pode.
  const two = checkersMoves(board({ 56: 1, 49: 2, 35: 2, 58: 1 }), 0);
  assert.deepEqual(two, [{ move: encode(56, 28), taken: [49, 35] }]);
  // A dama toma de longe e para em qualquer casa livre depois da peça.
  const far = checkersMoves(board({ 56: 3, 35: 2 }), 0);
  assert.deepEqual(
    far.map(({ move }) => move % 64).sort((a, b) => a - b),
    [7, 14, 21, 28],
  );
  // Pedra que chega à última linha vira dama.
  assert.equal(moveChecker(board({ 10: 1 }), { move: encode(10, 1), taken: [] })[1], 3);
});

test('reversi: discs flip in every direction and a stuck player passes', () => {
  assert.equal(describeReversi(REVERSI_START, 0).legal.length, 4);
  assert.deepEqual(flips(REVERSI_START, 19, 0), [27]);
  const cells = Array<number>(64).fill(0).with(0, 1).with(1, 2);
  // O segundo não tem onde jogar: a vez volta ao primeiro.
  const passed = describeReversi(cells, 1);
  assert.equal(passed.turn, 0);
  assert.equal(passed.alert, true);
  assert.deepEqual(passed.legal, [encode(2, 2)]);
  assert.equal(describeReversi(cells.with(1, 1), 1).result, 0);
});

for (const id of ['chess', 'checkers', 'reversi'] as const)
  test(`${id}: a move needs the turn, and the clock plays until the end`, () => {
    const [ana, bia] = [join('Ana'), join('Bia')];
    play(id, [ana, bia]);
    const view = () => screen.room.game as TableView;
    const peerOf = (seat: 0 | 1) => (view().boards[0]!.players[seat] === ana.room.you ? ana : bia);
    const choose = (peer: FakePeer, option: number) =>
      peer.say({
        type: 'game.action',
        action: { type: 'choose', round: view().boards[0]!.moves, option },
      });
    choose(peerOf(1), 0);
    assert.equal(view().boards[0]!.moves, 0);
    choose(peerOf(0), 119);
    assert.equal(view().boards[0]!.moves, 0);
    choose(peerOf(0), 0);
    assert.equal(view().boards[0]!.moves, 1);
    // Ninguém mais joga: o tempo faz os lances, até o fim ou o limite.
    for (let second = 0; second < 6_000 && view()?.phase === 'playing'; second++)
      mock.timers.tick(1_000);
    assert.equal(view().phase, 'reveal');
    assert.notEqual(view().boards[0]!.result, null);
  });

const contextOf = (count: number, rounds: number): GameContext => ({
  players: Array.from({ length: count }, (_, index) => `p${index}`),
  language: 'pt',
  isActive: () => true,
  hasLeft: () => false,
  rules: { seconds: 20, discussion: 0, rounds },
  speedBonus: true,
  draw: (bank, amount) => bank.slice(0, amount),
  house: [],
  teamOf: () => null,
  random: Math.random,
  hasScreen: () => true,
  toViewers: () => {},
});

/** Robôs jogam até o fim. `check` olha o painel depois de cada passo. */
function playOut(game: Game, players: readonly string[], check: () => void) {
  let now = 0;
  for (let step = 0; step < 20_000 && !game.finished; step++) {
    const moves = players.flatMap((id) => {
      const move = game.robotMove(id, 0.7);
      return move ? [{ id, move }] : [];
    });
    if (moves.length) for (const { id, move } of moves) game.act(id, move.action(), now);
    else game.advance((now = game.deadline));
    check();
  }
  assert.equal(game.finished, true);
}

test('truco: manilhas, suits and tied tricks', () => {
  const card = (rank: number, suit = 0) => ({ rank, suit });
  assert.equal(manilhaOf(card(6)), 7);
  assert.equal(manilhaOf(card(7)), 12);
  assert.equal(manilhaOf(card(3)), 4);
  const order = [
    card(4),
    card(12),
    card(11),
    card(14),
    card(3),
    card(7, 3),
    card(7, 0),
    card(7, 1),
  ];
  const strengths = [...order, card(7, 2)].map((item) => strengthOf(item, 7));
  assert.deepEqual(
    strengths,
    [...strengths].sort((a, b) => a - b),
  );
  assert.equal(handWinner([0]), null);
  assert.equal(handWinner([0, 1]), null);
  assert.equal(handWinner([0, 1, 1]), 1);
  assert.equal(handWinner([1, null]), 1);
  assert.equal(handWinner([0, 1, null]), 0);
  assert.equal(handWinner([null, 1]), 1);
  assert.equal(handWinner([null, null]), null);
  assert.equal(handWinner([null, null, null]), 'none');
});

test('truco: raises alternate, running pays the old stake and hands stay secret', () => {
  const context = contextOf(4, 1);
  const game = new TrucoGame(context, 0);
  const view = (viewer: string | null = null) => game.view(viewer, 0) as TrucoView;
  const table = () => view().tables[0]!;
  const choose = (id: string, option: number) =>
    game.act(id, { type: 'choose', round: table().step, option }, 0);
  assert.equal(view().yourHand.length, 0);
  const { seats, turn } = table();
  const caller = turn!;
  assert.equal(view(caller).yourHand.length, 3);
  const at = seats.indexOf(caller);
  const [rival, partner] = [seats[(at + 1) % 4]!, seats[(at + 2) % 4]!];
  choose(rival, 3);
  assert.equal(table().phase, 'playing');
  choose(caller, 3);
  assert.equal(table().raise, 3);
  choose(partner, 4);
  assert.equal(table().phase, 'raised');
  choose(rival, 3);
  assert.deepEqual([table().stake, table().raise], [3, 6]);
  choose(rival, 4);
  assert.equal(table().phase, 'raised');
  choose(partner, 5);
  assert.deepEqual(table().result, { team: at % 2 ? 0 : 1, points: 3, ran: true });
  assert.deepEqual([...table().score].sort(), [0, 3]);
});

test('truco: robots finish tables of every size, never past 12', () => {
  for (const count of [2, 3, 6, 12]) {
    const context = contextOf(count, 2);
    const game = new TrucoGame(context, 0);
    playOut(game, context.players, () => {
      const { tables } = game.view(null, 0);
      assert.ok(tables.every(({ score }) => Math.max(...score) <= 12));
    });
    assert.equal(game.history.length, 2);
  }
});

test('poker: hand ranking and side pots', () => {
  const hand = (text: string) =>
    text.split(' ').map((item) => ({
      rank: '..23456789TJQKA'.indexOf(item[0]!),
      suit: 'shcd'.indexOf(item[1]!),
    }));
  const ranked = [
    'As Kh 9c 7d 5s 3h 2c',
    'As Ah 9c 7d 5s 3h 2c',
    'As Ah 9c 9d 5s 3h 2c',
    'As Ah Ac 9d 5s 3h 2c',
    'As 2h 3c 4d 5s 9h 9c',
    '6s 2h 3c 4d 5s 9h 9c',
    'As Js 9s 7s 5s 3h 2c',
    'As Ah Ac 9d 9s 3h 2c',
    'As Ah Ac Ad 9s 3h 2c',
    '5h 6h 7h 8h 9h Ac Ad',
  ].map((text) => handScore(hand(text)));
  assert.deepEqual(
    ranked,
    [...ranked].sort((a, b) => a - b),
  );
  assert.deepEqual(ranked.map(categoryOf), [0, 1, 2, 3, 4, 4, 5, 6, 7, 8]);
  // Quem tem a melhor mão pôs só 100: leva 350, e o resto fica com a segunda melhor.
  const share = sharePot([
    { total: 100, score: 9 },
    { total: 300, score: 5 },
    { total: 300, score: 3 },
    { total: 50, score: null },
  ]);
  assert.deepEqual(share, [350, 400, 0, 0]);
  assert.deepEqual(sharePot([{ total: 75, score: 4 }, { total: 75, score: 4 }, { total: 1, score: null }]), [76, 75, 0]); // prettier-ignore
});

test('poker: chips are never created or lost, and cards stay secret', () => {
  for (const count of [2, 3, 12]) {
    const context = contextOf(count, 8);
    const game = new PokerGame(context, 0);
    playOut(game, context.players, () => {
      const view = game.view(null, 0) as PokerView;
      const { seats, pot, phase } = view;
      const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
      const chips = sum(seats.map((seat) => seat.chips)) + (phase === 'reveal' ? 0 : pot);
      assert.equal(chips, count * 1_000 + sum(seats.map(({ loan }) => loan)));
      assert.ok(seats.every((seat) => seat.chips >= 0));
      assert.equal(view.yourHand.length, 0);
      if (phase === 'playing') assert.ok(seats.every(({ cards }) => cards === null));
    });
    assert.equal(game.history.length, 1);
  }
});

test('golf: the ball rolls, bounces, sinks and falls in the water', () => {
  const field = {
    start: [20, 45],
    hole: [140, 45],
    walls: [],
    sand: [],
    water: [],
    bumpers: [],
  } as const;
  const soft = roll(field, [20, 45], 0, 0.3);
  assert.ok(soft.end[0] > 25 && soft.end[0] < 100 && soft.end[1] === 45);
  assert.equal(roll(field, [120, 45], 0, 0.4).isIn, true);
  // Forte demais, passa por cima.
  assert.equal(roll(field, [135, 45], 0, 1).path.length > 10, true);
  const walled = { ...field, walls: [[60, 0, 6, 90]] as const };
  assert.ok(roll(walled, [20, 45], 0, 0.9).end[0] < 60);
  assert.ok(
    roll({ ...field, sand: [[30, 0, 60, 90]] }, [20, 45], 0, 0.6).end[0] <
      roll(field, [20, 45], 0, 0.6).end[0],
  );
  assert.equal(roll({ ...field, water: [[40, 0, 20, 90]] }, [20, 45], 0, 0.8).isWet, true);
});

test('golf: every course, flipped or not, can be finished', () => {
  for (const course of COURSES.flatMap((item) => [item, flipped(item)])) {
    let solved = false;
    for (let attempt = 0; attempt < 12 && !solved; attempt++) {
      const context = { ...contextOf(1, 1), draw: <T>() => [course] as T[], random: Math.random };
      const game = new GolfGame(context, 0);
      let now = 0;
      while (game.view(null, 0).phase !== 'reveal') {
        const move = game.robotMove('p0', 1);
        if (move) game.act('p0', move.action(), now);
        else game.advance((now = game.deadline));
      }
      solved = game.view(null, 0).balls[0]!.isIn;
    }
    assert.ok(solved, JSON.stringify(course));
  }
});

test('golf: whole matches end, with at most six strokes a hole', () => {
  const context = contextOf(12, 9);
  const game = new GolfGame(context, 0);
  playOut(game, context.players, () =>
    assert.ok(game.view(null, 0).balls.every(({ strokes }) => strokes <= 6)),
  );
  assert.equal(game.history.length, 9);
});

test('president: every card is dealt, the table clears and the last hands over the best cards', () => {
  for (const count of [3, 4, 7, 12]) {
    const context = contextOf(count, 3);
    const game = new PresidentGame(context, 0);
    const hands = () =>
      context.players.map((id) => (game.view(id, 0) as PresidentView).yourHand.length);
    const dealt = hands().reduce((sum, size) => sum + size, 0);
    assert.equal(dealt, count > 6 ? 104 : 52);
    playOut(game, context.players, () => {
      const view = game.view(null, 0) as PresidentView;
      assert.equal(view.yourHand.length + view.options.length, 0);
      if (view.phase !== 'reveal') return;
      const places = view.seats.map(({ place }) => place!).sort((a, b) => a - b);
      assert.deepEqual(places, places.map((_, index) => index)); // prettier-ignore
    });
    assert.equal(game.history.length, 3);
    for (const round of game.history) {
      const points = round.map((entry) => entry.points).sort((a, b) => a - b);
      assert.deepEqual([points[0], points.at(-1)], [0, 100]);
    }
  }
});

test('president: only the same amount of a stronger card beats the table', () => {
  const context = contextOf(4, 1);
  const game = new PresidentGame(context, 0);
  const view = (id: string | null = null) => game.view(id, 0) as PresidentView;
  const opener = view().turn!;
  assert.ok(!view(opener).options.includes(120));
  const [open] = view(opener).options;
  game.act(opener, { type: 'choose', round: view().step, option: 120 }, 0);
  assert.equal(view().turn, opener);
  game.act(opener, { type: 'choose', round: view().step, option: open! }, 0);
  const next = view().turn!;
  assert.notEqual(next, opener);
  assert.equal(view().top!.cards.length, 1);
  const { options } = view(next);
  assert.equal(options.at(-1), 120);
  assert.ok(options.slice(0, -1).every((option) => option % 8 === 0 && option > open!));
  for (let turn = 0; turn < 3; turn++)
    game.act(view().turn!, { type: 'choose', round: view().step, option: 120 }, 0);
  assert.deepEqual([view().turn, view().top], [opener, null]);
});

test('yacht: what the dice are worth and robots filling the card', () => {
  const worth = (dice: number[]) => Array.from({ length: 10 }, (_, line) => worthOf(dice, line));
  assert.deepEqual(worth([1, 2, 3, 4, 5]), [1, 2, 3, 4, 5, 0, 20, 0, 0, 0]);
  assert.deepEqual(worth([6, 2, 3, 4, 5]).slice(6), [20, 0, 0, 0]);
  assert.deepEqual(worth([1, 2, 3, 4, 6]).slice(6), [0, 0, 0, 0]);
  assert.deepEqual(worth([3, 3, 3, 5, 5]), [0, 0, 9, 0, 10, 0, 0, 30, 0, 0]);
  assert.deepEqual(worth([4, 4, 4, 4, 1]).slice(6), [0, 0, 40, 0]);
  assert.deepEqual(worth([6, 6, 6, 6, 6]), [0, 0, 0, 0, 0, 30, 0, 0, 40, 50]);
  for (const count of [1, 12]) {
    const context = contextOf(count, 10);
    const game = new YachtGame(context, 0);
    playOut(game, context.players, () => {
      assert.ok(game.view(null, 0).seats.every(({ rolls }) => rolls <= 3));
    });
    assert.ok(game.scores().every(({ points }) => points > 0));
  }
});

test('yacht: held dice stay and a repeated tap does nothing', () => {
  const game = new YachtGame(contextOf(2, 3), 0);
  const seat = () => game.view('p0', 0).seats[0]!;
  const before = seat().dice;
  const { step } = game.view('p0', 0).yours!;
  game.act('p0', { type: 'choose', round: step, option: 0b00101 }, 0);
  assert.deepEqual([seat().dice[0], seat().dice[2]], [before[0], before[2]]);
  game.act('p0', { type: 'choose', round: step, option: 0 }, 0);
  assert.equal(seat().rolls, 2);
  game.act('p0', { type: 'choose', round: step + 1, option: 0 }, 0);
  game.act('p0', { type: 'choose', round: step + 2, option: 0 }, 0);
  assert.equal(seat().rolls, 3);
  game.act('p0', { type: 'choose', round: step + 2, option: 32 + 5 }, 0);
  assert.equal(seat().line, 5);
});

test('liar: ones are wild, bids only go up and dice stay secret until a doubt', () => {
  assert.equal(countFace([1, 1, 4, 4, 6], 4), 4);
  assert.ok(isHigher({ count: 3, face: 2 }, { count: 2, face: 6 }));
  assert.ok(isHigher({ count: 3, face: 5 }, { count: 3, face: 4 }));
  assert.ok(!isHigher({ count: 3, face: 4 }, { count: 3, face: 4 }));
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 6);
    const game = new LiarGame(context, 0);
    let before: LiarView['bid'] = null;
    playOut(game, context.players, () => {
      const { phase, seats, bid, yourDice } = game.view(null, 0);
      assert.equal(yourDice.length, 0);
      assert.ok(seats.every(({ dice }) => (dice === null) === (phase === 'playing')));
      if (bid && before && bid !== before) assert.ok(isHigher(bid, before));
      before = phase === 'playing' ? bid : null;
    });
    assert.equal(game.history.length, 6);
  }
});

test('liar: the doubt pays who was right and the loser starts with one die less', () => {
  const game = new LiarGame(contextOf(3, 2), 0);
  const view = () => game.view(null, 0);
  const first = view().turn!;
  game.act(first, { type: 'choose', round: view().step, option: 120 }, 0);
  assert.equal(view().phase, 'playing');
  // Quinze vezes o seis: impossível na prática com 15 dados.
  game.act(first, { type: 'choose', round: view().step, option: 14 * 5 + 4 }, 0);
  const doubter = view().turn!;
  game.act(doubter, { type: 'choose', round: view().step, option: 120 }, 0);
  const { result, seats } = view();
  assert.equal(result!.winnerId, result!.count >= 15 ? first : doubter);
  assert.equal(seats.flatMap(({ dice }) => dice!).length, 15);
  game.advance(game.deadline);
  assert.equal(view().turn, result!.loserId);
  assert.equal(view().total, 14);
});

test('sticks: guesses never repeat, hands stay closed and the exact guess pays more', () => {
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 4);
    const game = new SticksGame(context, 0);
    playOut(game, context.players, () => {
      const { phase, seats, total } = game.view(null, 0) as SticksView;
      const guesses = seats.flatMap(({ guess }) => (guess === null ? [] : [guess]));
      assert.equal(new Set(guesses).size, guesses.length);
      if (phase !== 'reveal') return assert.ok(seats.every(({ sticks }) => sticks === null));
      const best = Math.min(...guesses.map((guess) => Math.abs(guess - total!)));
      for (const { guess, points } of seats)
        assert.equal(points, Math.abs(guess! - total!) !== best ? 0 : best ? 50 : 100);
    });
    assert.equal(game.history.length, 4);
  }
});

test('mancala: sowing skips the rival store, captures, repeats the turn and ends', () => {
  const start = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
  assert.deepEqual(sow(start, 0, 2), {
    cells: [4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0],
    last: 6,
    again: true,
    captured: 0,
    result: null,
  });
  // Dá a volta sem pôr nada na casa 13, o depósito do outro, e captura na chegada.
  const long = sow([0, 0, 0, 0, 0, 9, 0, 1, 1, 1, 1, 1, 1, 7], 0, 5);
  assert.deepEqual(long.cells, [1, 0, 0, 0, 0, 0, 4, 2, 2, 2, 2, 0, 2, 7]);
  // A última semente em uma casa vazia própria leva a da frente.
  const capture = sow([1, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 5, 0, 0], 0, 0);
  assert.deepEqual([capture.captured, capture.cells[6], capture.cells[11]], [6, 6, 0]);
  const end = sow([0, 0, 0, 0, 0, 1, 20, 3, 0, 0, 0, 0, 0, 24], 0, 5);
  assert.deepEqual([end.result, end.again, end.cells[6], end.cells[13]], [1, false, 21, 27]);
});

test('mancala: seeds never appear or vanish and every match ends', () => {
  const context = contextOf(12, 2);
  const game = new MancalaGame(context, 0);
  playOut(game, context.players, () => {
    for (const { cells } of game.view(null, 0).boards)
      assert.equal(cells.reduce((sum, count) => sum + count, 0), 48); // prettier-ignore
  });
  assert.equal(game.history.length, 2);
});

test('ludo: tables, corners and robots reaching the end', () => {
  assert.deepEqual([2, 3, 4, 5, 7, 9, 12].map(seatsFor), [[2], [3], [4], [2, 3], [3, 4], [3, 3, 3], [4, 4, 4]]); // prettier-ignore
  assert.deepEqual([cellOf(0, 0), cellOf(3, 15), cellOf(1, -1), cellOf(1, 40)], [0, 5, null, null]);
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 1);
    const game = new LudoGame(context, 0);
    playOut(game, context.players, () => {
      for (const { seats, move } of game.view(null, 0).tables) {
        assert.ok(seats.every(({ tokens }) => tokens.every((item) => item >= -1 && item <= 44)));
        if (move) assert.ok(move.from < 0 ? move.to === 0 : move.to - move.from <= 6);
      }
    });
    assert.equal(game.history.length, 1);
    assert.ok(game.view(null, 0).tables.every(({ places }) => places!.length > 1));
  }
});

test('ludo: a hit sends the rival home and gives another roll', () => {
  let value = 0;
  const context = { ...contextOf(2, 1), random: () => value };
  const game = new LudoGame(context, 0);
  const table = () => game.view(null, 0).tables[0]!;
  const roll = (die: number) => {
    value = (die - 0.5) / 6;
    const { turn, seats, step } = table();
    game.act(seats[turn]!.playerId, { type: 'choose', round: step, option: 2 }, 0);
    game.advance(game.deadline);
  };
  // Os dois saem de cantos opostos, a 20 casas um do outro.
  for (const die of [5, 1, 5, 1, 5, 1, 4]) roll(die);
  assert.deepEqual(table().seats.map(({ tokens }) => tokens[0]), [19, 3]); // prettier-ignore
  assert.equal(table().turn, 1);
  roll(1);
  value = 4.5 / 6;
  const { seats, step } = table();
  game.act(seats[0]!.playerId, { type: 'choose', round: step, option: 2 }, 0);
  assert.deepEqual(table().move, { seat: 0, token: 0, from: 19, to: 24, hits: [{ seat: 1, token: 0, from: 4 }] }); // prettier-ignore
  assert.deepEqual(table().seats[1]!.tokens, [-1, -1]);
  game.advance(game.deadline);
  assert.deepEqual([table().turn, table().phase], [0, 'rolling']);
});

test('penalty: results, a rival for everyone and secrets until the kick', () => {
  assert.equal(outcomeOf(4, 1, false), 'saved');
  assert.equal(outcomeOf(4, 0, true), 'goal');
  assert.equal(outcomeOf(1, 1, false), 'goal');
  assert.equal(outcomeOf(1, 1, true), 'missed');
  for (const count of [2, 3, 12]) {
    const context = contextOf(count, 5);
    const game = new PenaltyGame(context, 0);
    playOut(game, context.players, () => {
      const { phase, shots, yours } = game.view(null, 0);
      assert.equal(yours, null);
      assert.equal(new Set(shots.map(({ keeperId }) => keeperId)).size, count);
      for (const { kickerId, keeperId, kick, dive, result } of shots) {
        assert.notEqual(kickerId, keeperId);
        assert.equal([kick, dive, result].includes(null), phase === 'choosing');
      }
    });
    assert.equal(game.history.length, 5);
    const paid = game.history.flat().reduce((sum, { points }) => sum + points, 0);
    const { totals } = game.view(null, 0);
    assert.equal(paid, 50 * totals.reduce((sum, { goals, saves }) => sum + goals + saves, 0));
  }
});

test('donkey: four of a kind slams, the last one gets a letter and nobody sees the other hands', () => {
  for (const count of [3, 5, 12]) {
    const context = contextOf(count, 3);
    const game = new DonkeyGame(context, 0);
    let losers = 0;
    let step = 0;
    playOut(game, context.players, () => {
      const view = game.view(null, 0) as DonkeyView;
      assert.equal(view.yourHand.length, 0);
      const cards = context.players.flatMap((id) => (game.view(id, 0) as DonkeyView).yourHand);
      assert.equal(new Set(cards.map(({ suit, rank }) => suit * 20 + rank)).size, count * 4);
      if (view.phase !== 'reveal' || view.step === step) return;
      step = view.step;
      if (!view.loserId) return;
      losers++;
      assert.notEqual(view.loserId, view.slams[0]);
      assert.equal(new Set(view.winnerHand!.map(({ rank }) => rank)).size, 1);
    });
    const { seats } = game.view(null, 0) as DonkeyView;
    assert.equal(
      seats.reduce((sum, { letters }) => sum + letters, 0),
      losers,
    );
  }
});

test('donkey: slamming without four of a kind costs points once per pass', () => {
  const context = contextOf(12, 1);
  const game = new DonkeyGame(context, 0);
  const id = context.players.find(
    (player) =>
      new Set((game.view(player, 0) as DonkeyView).yourHand.map(({ rank }) => rank)).size > 1,
  )!;
  for (let time = 0; time < 3; time++) game.act(id, { type: 'choose', round: 1, option: 4 }, 0);
  assert.equal((game.view(null, 0) as DonkeyView).phase, 'passing');
  assert.equal(game.scores().find(({ playerId }) => playerId === id)!.points, -20);
});

test('bingo: only drawn numbers can be marked, and only a full line wins', () => {
  const context = contextOf(4, 1);
  const game = new BingoGame(context, 0);
  const view = (id: string | null = 'p0') => game.view(id, 0) as BingoView;
  assert.deepEqual([view(null).yourCard, view().yourMarks], [[], [12]]);
  const { yourCard } = view();
  yourCard.forEach((number, cell) => {
    if (cell !== 12) assert.equal(Math.ceil(number / 15), (cell % 5) + 1);
  });
  game.act('p0', { type: 'choose', round: 1, option: 0 }, 0);
  game.act('p0', { type: 'choose', round: 1, option: 25 }, 0);
  assert.deepEqual([view().yourMarks, view().winners], [[12], []]);
  while (view().phase === 'playing' && view().seats[0]!.missing) {
    game.advance(0);
    const cell = yourCard.indexOf(view().balls.at(-1)!);
    if (cell >= 0) game.act('p0', { type: 'choose', round: 1, option: cell }, 0);
  }
  game.act('p0', { type: 'choose', round: 1, option: 25 }, 0);
  assert.equal(view().winners[0]!.playerId, 'p0');
  assert.deepEqual(view(null).seats[0]!.marks, view().yourMarks);
  assert.equal(view().seats[0]!.place, 0);
  playOut(game, context.players, () => {});
  assert.equal(game.scores()[0]!.points, 100);
});

test('hangman: accents are free, misses end the turn and the word stays secret', () => {
  const words = [{ category: 'Lugar', word: 'Avião' }];
  const context = { ...contextOf(2, 1), draw: () => words as never[] };
  const game = new HangmanGame(context, 0);
  const view = (id: string | null = 'p0') => game.view(id, 0) as HangmanView;
  const say = (id: string, letters: string) => {
    for (const letter of letters)
      game.act(id, { type: 'choose', round: 1, option: letter.charCodeAt(0) - 65 }, 0);
  };
  say('p0', 'AX');
  assert.deepEqual(view().yourWord, ['A', null, null, 'Ã', null]);
  assert.deepEqual([view().boards[0]!.misses, view().boards[0]!.found, view().word], [1, 2, null]);
  assert.deepEqual([view(null).yourWord, view(null).yourLetters], [[], []]);
  say('p0', 'VIO');
  say('p1', 'BCDEFGHA');
  assert.equal(view().word, 'AVIÃO');
  assert.deepEqual(
    view().boards.map(({ points, misses }) => [points, misses]),
    [
      [160, 1],
      [0, 6],
    ],
  );
});

test('mill: neighbours, protected pieces and every match ends', () => {
  assert.equal(MILLS.length, 16);
  assert.equal(NEAR.flat().length, 64);
  // Trilha do outro em 0, 1 e 2: só a solta em 5 pode sair.
  const cells = Array<number>(24).fill(0);
  for (const cell of [0, 1, 2, 5]) cells[cell] = 2;
  assert.deepEqual(removable(cells, 0), [5]);
  cells[5] = 0;
  assert.deepEqual(removable(cells, 0), [0, 1, 2]);
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 1);
    const game = new MillGame(context, 0);
    playOut(game, context.players, () => {
      for (const { cells: now, hands, result, steps } of (game.view(null, 0) as MillView).boards) {
        for (const side of [0, 1])
          assert.ok(now.filter((cell) => cell === side + 1).length + hands[side]! <= 9);
        assert.ok(result !== null || steps.length);
      }
    });
  }
});

test('darts: the rings of the board and three darts each', () => {
  const at = (degrees: number, distance: number) => {
    const angle = (degrees * Math.PI) / 180;
    return scoreOf(Math.sin(angle) * distance, -Math.cos(angle) * distance);
  };
  assert.deepEqual([at(0, 0), at(0, 12), at(0, 59), at(0, 95), at(0, 101)], [50, 25, 60, 40, 0]);
  assert.deepEqual(
    [at(18, 30), at(90, 30), at(180, 30), at(270, 30), at(342, 30)],
    [1, 6, 3, 11, 5],
  );
  const context = contextOf(3, 2);
  const game = new DartsGame(context, 0);
  for (let dart = 0; dart < 5; dart++) game.act('p0', { type: 'dart', round: 1, x: 0, y: 0 }, 0);
  assert.equal((game.view(null, 0) as DartsView).seats[0]!.darts.length, 3);
  playOut(game, context.players, () => {});
  assert.equal(game.history.length, 2);
});

test('bowling: gutters, strikes and two balls per round', () => {
  const all = Array.from({ length: 10 }, (_, pin) => pin);
  assert.deepEqual(knock(all, 0, 22), []);
  assert.deepEqual(knock([9], 18, 18), [9]);
  assert.ok([2, 2.5, 3, 3.5].some((to) => knock(all, 0, to).length === 10));
  assert.ok(knock(all, 0, 14).length < 7);
  assert.deepEqual([frameScore([10]), frameScore([7, 3]), frameScore([4, 2]), frameScore([])], [30, 17, 6, 0]); // prettier-ignore
  const context = contextOf(4, 3);
  const game = new BowlingGame(context, 0);
  for (let ball = 0; ball < 3; ball++)
    game.act('p0', { type: 'dart', round: 1, x: -100, y: -100 }, 0);
  assert.deepEqual((game.view(null, 0) as BowlingView).seats[0]!.frames, [[0, 0]]);
  playOut(game, context.players, () => {
    for (const { frames } of (game.view(null, 0) as BowlingView).seats)
      for (const frame of frames) assert.ok(frame.reduce((sum, pins) => sum + pins, 0) <= 10);
  });
  assert.equal(game.history.length, 3);
});

test('pegs: jumps, undo and a way to finish in the center', () => {
  assert.deepEqual(PEG_BOARDS.map((cells) => cells.length), [9, 16, 32]); // prettier-ignore
  assert.equal(pegSteps(new Set(PEG_BOARDS[2])).length, 4);
  // Busca em profundidade nos dois menores: dá para acabar com um só, no meio.
  for (const cells of PEG_BOARDS.slice(0, 2)) {
    const seen = new Set<string>();
    const solves = (now: ReadonlySet<number>): boolean => {
      if (now.size === 1) return now.has(24);
      const key = [...now].sort((a, b) => a - b).join();
      if (seen.has(key)) return false;
      seen.add(key);
      return pegSteps(now).some((step) => solves(jump(now, step)));
    };
    assert.ok(solves(new Set(cells)));
  }
  const context = contextOf(3, 3);
  const game = new PegsGame(context, 0);
  const view = () => game.view('p0', 0) as PegsView;
  const choose = (option: number) =>
    game.act('p0', { type: 'choose', round: view().yourStep, option }, 0);
  choose(100);
  assert.equal(view().canUndo, false);
  choose(0);
  assert.equal(view().seats[0]!.cells.length, 8);
  choose(100);
  assert.deepEqual([view().seats[0]!.cells.length, view().canUndo], [9, false]);
  assert.deepEqual((game.view(null, 0) as PegsView).yourSteps, []);
  playOut(game, context.players, () => {});
  assert.equal(game.history.length, 3);
});

test('briscola: trumps, secret hands and 120 points in every match', () => {
  const card = (rank: number, suit: number) => ({ rank, suit });
  assert.equal(beatsLead(card(7, 0), card(14, 0), 3), true);
  assert.equal(beatsLead(card(13, 0), card(7, 0), 3), true);
  assert.equal(beatsLead(card(2, 0), card(14, 1), 3), false);
  assert.equal(beatsLead(card(14, 0), card(2, 3), 3), true);
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 1);
    const game = new BriscolaGame(context, 0);
    playOut(game, context.players, () => {
      const view = game.view(null, 0) as BriscolaView;
      assert.deepEqual(view.yourHand, []);
      assert.ok(!JSON.stringify(view).includes('hands') && !JSON.stringify(view).includes('stock'));
      for (const board of view.boards) {
        if (board.result !== null) assert.equal(board.points[0] + board.points[1], 120);
      }
    });
  }
});

/** Cartas como '7h': o valor e o naipe em inglês. */
const cardsOf = (text: string): SuitCard[] =>
  text.split(' ').map((item) => {
    const ranks: Record<string, number> = { A: 14, K: 13, Q: 12, J: 11 };
    const rank = item.slice(0, -1);
    return { rank: ranks[rank] ?? Number(rank), suit: 'shcd'.indexOf(item.at(-1)!) };
  });

/** O painel nunca recebe mãos, e a colocação do fim começa em zero. */
function checkCards(game: Game) {
  const view = game.view(null, 0) as CardTableView;
  assert.equal(view.yourHand.length, 0);
  if (view.phase !== 'reveal') return view;
  assert.equal(Math.min(...view.seats.map(({ place }) => place!)), 0);
  assert.equal(view.turn, null);
  return view;
}

test('hearts: follow the suit, hearts wait to be broken and the round is played out', () => {
  const hand = cardsOf('4s Qs 9h 2c');
  assert.deepEqual(heartsOptions(hand, 0, false), [0, 1]);
  assert.deepEqual(heartsOptions(hand, 3, false), [0, 1, 2, 3]);
  assert.deepEqual(heartsOptions(hand, null, false), [0, 1, 3]);
  assert.deepEqual(heartsOptions(hand, null, true), [0, 1, 2, 3]);
  assert.deepEqual(heartsOptions(cardsOf('4h 9h'), null, false), [0, 1]);
  assert.deepEqual(hand.map(penaltyOf), [0, 5, 1, 0]);
  for (const count of [3, 4, 7, 12]) {
    const context = contextOf(count, 2);
    const game = new HeartsGame(context, 0);
    playOut(game, context.players, () => {
      const view = checkCards(game) as HeartsView;
      assert.ok(view.trick.length <= count);
      if (view.lastTrick) assert.equal(view.lastTrick.cards.length, count);
      if (view.phase === 'reveal') assert.ok(view.seats.every(({ cards }) => cards === 0));
    });
    assert.equal(game.history.length, 2);
    for (const round of game.history)
      assert.ok(round.every(({ points }) => points >= 0 && points <= 100));
  }
});

test('cheat: a caught lie takes the pile, a wrong doubt pays for it', () => {
  assert.deepEqual([0, 1, 9, 12, 13].map(cheatRank), [14, 2, 10, 13, 14]);
  for (const isLie of [true, false]) {
    // Procura uma mão que tenha, ou não, o ás que abre a rodada.
    for (;;) {
      const context = contextOf(4, 1);
      const game = new CheatGame(context, 0);
      const [liar] = context.players.filter((id) => (game.view(id, 0) as CheatView).turn === id);
      const doubter = context.players.find((id) => id !== liar)!;
      const { yourHand } = game.view(liar!, 0) as CheatView;
      const index = yourHand.findIndex(({ rank }) => (rank !== 14) === isLie);
      if (index < 0) continue;
      const { step } = game.view(null, 0) as CheatView;
      game.act(liar!, { type: 'cells', round: step, values: [index] }, 0);
      const waiting = game.view(null, 0) as CheatView;
      assert.equal(waiting.phase, 'doubting');
      assert.deepEqual(waiting.claim, { playerId: liar, count: 1, rank: 14 });
      assert.equal(waiting.result, null);
      game.act(liar!, { type: 'choose', round: waiting.step, option: 1 }, 0);
      assert.equal((game.view(null, 0) as CheatView).phase, 'doubting');
      game.act(doubter, { type: 'choose', round: waiting.step, option: 1 }, 0);
      const { result, phase } = game.view(null, 0) as CheatView;
      assert.equal(phase, 'opened');
      assert.equal(result!.takerId, isLie ? liar : doubter);
      break;
    }
  }
  for (const count of [3, 6, 12]) {
    const context = contextOf(count, 1);
    const game = new CheatGame(context, 0);
    playOut(game, context.players, () => checkCards(game));
    assert.equal(Math.max(...game.history[0]!.map(({ points }) => points)), 100);
  }
});

test('old maid: pairs leave, the odd card stays with the last one', () => {
  assert.deepEqual(dropPairs(cardsOf('4s 9h 4h 4c 9d')), cardsOf('4c'));
  for (const count of [3, 5, 12]) {
    const context = contextOf(count, 2);
    const game = new OldMaidGame(context, 0);
    playOut(game, context.players, () => {
      const view = checkCards(game) as OldMaidView;
      if (view.drawn && !view.drawn.isPair) assert.equal(view.drawn.card, null);
      if (view.phase !== 'reveal') return;
      const loser = view.seats.find(({ place }) => place === count - 1)!;
      assert.deepEqual((game.view(loser.playerId, 0) as OldMaidView).yourHand, [{ rank: 0, suit: 0 }]); // prettier-ignore
      assert.equal(view.seats.filter(({ cards }) => cards).length, 1);
    });
    assert.equal(game.history.length, 2);
  }
});

test('rummy: sets, runs with the ace on both ends and a hand that closes', () => {
  const melds = ['7s 7h 7c', '4d 5d 6d', 'As 2s 3s', 'Qh Kh Ah', '7s 7h 7c 7d'];
  assert.ok(melds.every((text) => isMeld(cardsOf(text))));
  const wrong = ['7s 7h', '7s 7h 7s', '4d 5d 7d', '4d 5h 6d', 'Kh Ah 2h'];
  assert.ok(!wrong.some((text) => isMeld(cardsOf(text))));
  // O 7 de ouros serve aos dois jogos, e só um arranjo usa as nove cartas.
  assert.equal(bestMelds(cardsOf('7s 7h 7c 7d 5d 6d Js Jh Jc')).flat().length, 9);
  assert.equal(bestMelds(cardsOf('4d 5d 6d 7d 8d 9d 2s 9h Kc')).flat().length, 6);
  for (const count of [2, 5, 12]) {
    const context = contextOf(count, 1);
    const game = new RummyGame(context, 0);
    playOut(game, context.players, () => {
      const view = checkCards(game) as RummyView;
      if (view.phase === 'reveal' && view.winnerMelds)
        assert.equal(view.winnerMelds.flat().length, 9);
      else assert.equal(view.winnerMelds, null);
    });
  }
});
