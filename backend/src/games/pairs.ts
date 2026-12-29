import type { GameAction, PairBoard } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
const WIN = 100;
const DRAW = 50;
/** Depois de perder o tempo tantas vezes seguidas, a pessoa provavelmente saiu: o adversário não espera mais. */
const IDLE_MISSES = 2;
const IDLE_MS = 5_000;

interface Match<Board> {
  board: Board;
  deadline: number;
  /** Jogadas seguidas em que o tempo de cada um acabou. */
  readonly misses: [number, number];
}

/** Um contra um, com todas as duplas ao mesmo tempo. A cada rodada, um adversário novo. */
export abstract class PairsGame<Board extends PairBoard> extends Game {
  private round = 0;
  private phase: 'playing' | 'reveal' = 'playing';
  private matches: Match<Board>[] = [];
  private resting: string | null = null;
  private readonly order: string[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.start(now);
  }

  protected abstract emptyBoard(start: Omit<PairBoard, 'cells'>): Board;
  /** As jogadas permitidas a quem está na vez. */
  protected abstract options(board: Board): readonly number[];
  /** O tabuleiro depois da jogada, com `line` e `result`. A vez quem troca é esta classe. */
  protected abstract play(board: Board, option: number): Board;
  protected abstract bestOption(board: Board, skill: number): number;

  /** De quem é a vez depois da jogada. */
  protected nextTurn(_board: Board, turn: 0 | 1): 0 | 1 {
    return turn ? 0 : 1;
  }

  /** A jogada de quem não jogou a tempo: uma qualquer. */
  protected lateOption(board: Board): number {
    return this.shuffle(this.options(board))[0]!;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const match = this.turnOf(playerId);
    if (action.type !== 'choose' || !match || action.round !== match.board.moves) return;
    if (!this.options(match.board).includes(action.option)) return;
    match.misses[match.board.turn] = 0;
    this.move(match, action.option, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const match = this.turnOf(id);
    if (!match) return null;
    const { board } = match;
    return {
      key: `${this.round}-${board.moves}`,
      delayMs: this.think(skill, 1_200, 2_500),
      action: () => ({
        type: 'choose',
        round: board.moves,
        option: this.bestOption(board, skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    if (this.matches.every(({ board }) => board.result !== null)) this.close(now);
    else this.updateDeadline();
  }

  /** Quem saiu perde a partida em andamento. */
  override hurry(now: number): void {
    if (this.phase !== 'playing') return;
    for (const match of this.matches) {
      if (match.board.result !== null) continue;
      const left = match.board.players.map((id) => this.context.hasLeft(id));
      if (!left.includes(true)) continue;
      match.board = { ...match.board, result: left[0] && left[1] ? 'draw' : left[0] ? 1 : 0 };
      this.note(match.board);
    }
    this.settle(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      for (const match of this.matches)
        if (match.board.result === null && match.deadline <= now) {
          match.misses[match.board.turn]++;
          this.move(match, this.lateOption(match.board), now);
        }
      this.settle(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  protected baseView(viewer: string | null, now: number) {
    return {
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Cada tabuleiro tem o seu tempo.
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      boards: this.matches.map(({ board, deadline }): Board => ({
        ...board,
        remainingMs: Math.max(0, deadline - now),
      })),
      resting: this.resting,
    };
  }

  /** A partida em que é a vez de `playerId`. */
  private turnOf(playerId: string): Match<Board> | undefined {
    if (this.phase !== 'playing') return undefined;
    return this.matches.find(
      ({ board }) => board.result === null && board.players[board.turn] === playerId,
    );
  }

  private move(match: Match<Board>, option: number, now: number): void {
    const { turn, moves } = match.board;
    const played = this.play(match.board, option);
    const next = this.nextTurn(played, turn);
    match.board = { ...played, turn: next, moves: moves + 1 };
    match.deadline = now + (match.misses[next] < IDLE_MISSES ? this.answerMs : IDLE_MS);
    if (match.board.result !== null) this.note(match.board);
  }

  private note({ players, result }: Board): void {
    if (result === null) return;
    if (result === 'draw') for (const id of players) this.award(id, DRAW, 'draw');
    else this.award(players[result], WIN, 'win');
    players.forEach((id, index) => this.tally.add(id, 'duels', result === index ? 1 : 0, 1));
  }

  private updateDeadline(): void {
    this.deadline = Math.min(
      ...this.matches.filter(({ board }) => board.result === null).map(({ deadline }) => deadline),
    );
  }

  private close(now: number): void {
    if (this.resting) this.award(this.resting, DRAW, 'rest');
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Rodízio: o primeiro fica parado e os outros giram, para ninguém repetir o adversário tão cedo. */
  private start(now: number): void {
    const present = this.order.filter((id) => !this.context.hasLeft(id));
    const seats: (string | null)[] = present.length > 1 ? present : [...this.order];
    if (seats.length % 2) seats.push(null);
    const [first, ...others] = seats;
    const turns = this.round % others.length;
    const circle = [first!, ...others.slice(turns), ...others.slice(0, turns)];
    this.matches = [];
    this.resting = null;
    for (let index = 0; index < circle.length / 2; index++) {
      const pair = [circle[index]!, circle[circle.length - 1 - index]!];
      if (pair.includes(null as never)) this.resting = pair.find((id) => id !== null)!;
      else
        this.matches.push({
          board: this.emptyBoard({
            players: (this.round % 2 ? pair.reverse() : pair) as [string, string],
            turn: 0,
            moves: 0,
            remainingMs: 0,
            result: null,
            line: [],
          }),
          deadline: now + this.answerMs,
          misses: [0, 0],
        });
    }
    this.phase = 'playing';
    this.updateDeadline();
  }
}
