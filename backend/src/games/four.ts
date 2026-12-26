import { FOUR, type FourBoard, type FourView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
const WIN = 100;
const DRAW = 50;
const { columns, rows } = FOUR;

interface Board {
  readonly players: readonly [string, string];
  readonly cells: number[];
  turn: 0 | 1;
  moves: number;
  deadline: number;
  result: FourBoard['result'];
  line: readonly number[];
}

/** A casa em que a ficha para, ou nulo com a coluna cheia. */
export function landing(cells: readonly number[], column: number): number | null {
  for (let row = rows - 1; row >= 0; row--)
    if (!cells[row * columns + column]) return row * columns + column;
  return null;
}

/** As fichas alinhadas que passam por `cell`. Vazio se não chegam a quatro. */
export function lineAt(cells: readonly number[], cell: number): number[] {
  const mark = cells[cell];
  const found = new Set<number>();
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ] as const) {
    const line = [cell];
    for (const side of [1, -1]) {
      let x = (cell % columns) + dx * side;
      let y = Math.floor(cell / columns) + dy * side;
      while (x >= 0 && x < columns && y >= 0 && y < rows && cells[y * columns + x] === mark) {
        line.push(y * columns + x);
        x += dx * side;
        y += dy * side;
      }
    }
    if (line.length >= 4) for (const item of line) found.add(item);
  }
  return [...found];
}

/** Um contra um, com todas as duplas ao mesmo tempo. A cada rodada, um adversário novo. */
export class FourGame extends Game {
  private round = 0;
  private phase: FourView['phase'] = 'playing';
  private boards: Board[] = [];
  private resting: string | null = null;
  private readonly order: string[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const board = this.boardOf(playerId);
    if (action.type !== 'choose' || this.phase !== 'playing' || !board) return;
    if (board.result !== null || board.players[board.turn] !== playerId) return;
    if (action.round !== board.moves || action.option >= columns) return;
    this.drop(board, action.option, now);
    this.settle(now);
  }

  /** Vence se der, impede o adversário e, no resto, prefere o meio. */
  override robotMove(id: string, skill: number): RobotMove | null {
    const board = this.boardOf(id);
    if (this.phase !== 'playing' || !board || board.result !== null) return null;
    if (board.players[board.turn] !== id) return null;
    return {
      key: `${this.round}-${board.moves}`,
      delayMs: this.think(skill, 1_200, 2_500),
      action: () => ({
        type: 'choose',
        round: board.moves,
        option: this.bestColumn(board, skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    if (this.boards.every((board) => board.result !== null)) this.close(now);
    else this.updateDeadline();
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      // Quem não joga a tempo solta a ficha em uma coluna qualquer.
      for (const board of this.boards)
        if (board.result === null && board.deadline <= now)
          this.drop(board, this.shuffle(this.openColumns(board.cells))[0]!, now);
      this.settle(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): FourView {
    return {
      id: 'four',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Cada tabuleiro tem o seu tempo.
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      boards: this.boards.map(({ deadline, ...board }) => ({
        ...board,
        remainingMs: Math.max(0, deadline - now),
      })),
      resting: this.resting,
    };
  }

  private boardOf(playerId: string): Board | undefined {
    return this.boards.find((board) => board.players.includes(playerId));
  }

  private openColumns(cells: readonly number[]): number[] {
    return Array.from({ length: columns }, (_, column) => column).filter(
      (column) => landing(cells, column) !== null,
    );
  }

  private bestColumn(board: Board, skill: number): number {
    const open = this.openColumns(board.cells);
    const wins = (mark: number) =>
      open.find((column) => {
        const cell = landing(board.cells, column)!;
        const cells = [...board.cells];
        cells[cell] = mark;
        return lineAt(cells, cell).length > 0;
      });
    const own = board.turn + 1;
    const smart = this.chance(skill) ? (wins(own) ?? wins(3 - own)) : undefined;
    if (smart !== undefined) return smart;
    const middle = open.filter((column) => Math.abs(column - 3) <= 1);
    return this.shuffle(middle.length && this.chance(skill) ? middle : open)[0]!;
  }

  private drop(board: Board, column: number, now: number): void {
    const cell = landing(board.cells, column);
    if (cell === null) return;
    board.cells[cell] = board.turn + 1;
    board.moves++;
    board.line = lineAt(board.cells, cell);
    if (board.line.length) {
      board.result = board.turn;
      this.award(board.players[board.turn], WIN);
    } else if (board.moves === board.cells.length) {
      board.result = 'draw';
      for (const id of board.players) this.award(id, DRAW);
    }
    if (board.result !== null)
      board.players.forEach((id, index) =>
        this.tally.add(id, 'duels', board.result === index ? 1 : 0, 1),
      );
    board.turn = board.turn ? 0 : 1;
    board.deadline = now + this.answerMs;
  }

  private updateDeadline(): void {
    this.deadline = Math.min(
      ...this.boards.filter((board) => board.result === null).map((board) => board.deadline),
    );
  }

  private close(now: number): void {
    if (this.resting) this.award(this.resting, DRAW);
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Rodízio: o primeiro fica parado e os outros giram, para ninguém repetir o adversário tão cedo. */
  private start(now: number): void {
    const seats: (string | null)[] = [...this.order];
    if (seats.length % 2) seats.push(null);
    const [first, ...others] = seats;
    const turns = this.round % others.length;
    const circle = [first!, ...others.slice(turns), ...others.slice(0, turns)];
    this.boards = [];
    this.resting = null;
    for (let index = 0; index < circle.length / 2; index++) {
      const pair = [circle[index]!, circle[circle.length - 1 - index]!];
      if (pair.includes(null as never)) this.resting = pair.find((id) => id !== null)!;
      else
        this.boards.push({
          players: (this.round % 2 ? pair.reverse() : pair) as [string, string],
          cells: Array<number>(columns * rows).fill(0),
          turn: 0,
          moves: 0,
          deadline: now + this.answerMs,
          result: null,
          line: [],
        });
    }
    this.phase = 'playing';
    this.updateDeadline();
  }
}
