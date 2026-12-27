import type { GameAction, QueensView } from '@muvuki/shared';
import { Game, shuffle, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const SOLVED = 100;
/** Lado do tabuleiro em cada rodada. As seguintes repetem o último. */
const SIZES = [6, 7, 8] as const;

export interface QueensPuzzle {
  readonly size: number;
  /** A região de cada casa. */
  readonly regions: readonly number[];
  /** As casas das rainhas, uma por linha. */
  readonly solution: readonly number[];
}

/** Posições válidas, uma coluna por linha, até achar `limit`. Sem `regions`, só as regras de linha e coluna. */
export function solveQueens(size: number, regions: readonly number[], limit = 2): number[][] {
  const found: number[][] = [];
  const columns: number[] = [];
  const place = (usedColumns: number, usedRegions: number): void => {
    const row = columns.length;
    if (row === size) {
      found.push([...columns]);
      return;
    }
    for (let column = 0; column < size && found.length < limit; column++) {
      const region = 1 << regions[row * size + column]!;
      if (usedColumns & (1 << column) || usedRegions & region) continue;
      if (row && Math.abs(columns[row - 1]! - column) === 1) continue;
      columns.push(column);
      place(usedColumns | (1 << column), usedRegions | region);
      columns.pop();
    }
  };
  place(0, 0);
  return found;
}

const neighbors = (cell: number, size: number) =>
  [
    cell % size ? cell - 1 : -1,
    cell % size < size - 1 ? cell + 1 : -1,
    cell - size,
    cell + size,
  ].filter((other) => other >= 0 && other < size * size);

/** As casas da região continuam ligadas sem `removed`. */
function staysWhole(regions: readonly number[], size: number, removed: number): boolean {
  const cells = regions.flatMap((region, cell) =>
    region === regions[removed] && cell !== removed ? [cell] : [],
  );
  if (!cells.length) return false;
  const reached = new Set([cells[0]!]);
  for (const cell of reached)
    for (const other of neighbors(cell, size)) if (cells.includes(other)) reached.add(other);
  return reached.size === cells.length;
}

/** Um tabuleiro com uma solução só: sorteia as rainhas, cresce as regiões e corrige até não sobrar dúvida. */
export function createQueens(size: number, random: () => number): QueensPuzzle {
  for (;;) {
    let columns: number[];
    do columns = shuffle([...Array(size).keys()], random);
    while (columns.some((column, row) => row && Math.abs(columns[row - 1]! - column) === 1));
    const solution = columns.map((column, row) => row * size + column);
    const regions = Array<number>(size * size).fill(-1);
    solution.forEach((cell, region) => (regions[cell] = region));
    while (regions.includes(-1)) {
      const open = regions.flatMap((region, cell) =>
        region < 0 && neighbors(cell, size).some((other) => regions[other]! >= 0) ? [cell] : [],
      );
      const cell = open[Math.floor(random() * open.length)]!;
      const near = neighbors(cell, size).filter((other) => regions[other]! >= 0);
      regions[cell] = regions[near[Math.floor(random() * near.length)]!]!;
    }
    // Cada solução a mais perde uma casa para a região vizinha.
    for (let step = 0; step < 60; step++) {
      const other = solveQueens(size, regions)
        .map((found) => found.map((column, row) => row * size + column))
        .find((found) => found.some((cell, row) => cell !== solution[row]));
      if (!other) return { size, regions, solution };
      const extra = shuffle(
        other.filter((cell) => !solution.includes(cell) && staysWhole(regions, size, cell)),
        random,
      );
      const moves = extra.flatMap((cell) =>
        neighbors(cell, size)
          .map((near) => ({ cell, region: regions[near]! }))
          .filter(({ region }) => region !== regions[cell]),
      );
      const move = moves[Math.floor(random() * moves.length)];
      if (!move) break;
      regions[move.cell] = move.region;
    }
  }
}

/** Uma rainha por linha, coluna e região, sem encostar. Todos resolvem o mesmo tabuleiro ao mesmo tempo. */
export class QueensGame extends Game {
  private round = 0;
  private phase: QueensView['phase'] = 'playing';
  private puzzle!: QueensPuzzle;
  private readonly placed = new Map<string, readonly number[]>();
  private readonly solved = new Set<string>();
  private readonly earned = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'cells' || action.round !== this.round + 1) return;
    if (this.phase !== 'playing' || this.solved.has(playerId)) return;
    const { size, solution } = this.puzzle;
    if (action.values.length > size || action.values.some((cell) => cell >= size * size)) return;
    this.placed.set(playerId, action.values);
    if (action.values.length !== size || !solution.every((cell) => action.values.includes(cell)))
      return;
    this.solved.add(playerId);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.placed.has(id)) return null;
    return {
      key: `${this.round}`,
      delayMs: this.think(skill, 25_000, 60_000),
      action: () => ({
        type: 'cells',
        round: this.round + 1,
        values: this.puzzle.solution.slice(this.chance(skill) ? 0 : 2),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing' && this.everyoneIn(this.solved)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const isRight = (id: string) => this.solved.has(id);
      const bonuses = this.speedBonus(isRight);
      this.noteAnswers(isRight);
      for (const id of this.solved) {
        const points = SOLVED + (bonuses.get(id) ?? 0);
        this.earned.set(id, points);
        this.award(id, points);
      }
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): QueensView {
    const participating = this.isPlaying(viewer);
    return {
      id: 'queens',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      size: this.puzzle.size,
      regions: this.puzzle.regions,
      boards: this.context.players.map((playerId) => ({
        playerId,
        count: this.placed.get(playerId)?.length ?? 0,
        timeMs: this.timeOf(playerId),
        points: this.phase === 'reveal' ? (this.earned.get(playerId) ?? 0) : null,
      })),
      yourCells: participating ? (this.placed.get(viewer) ?? []) : [],
      solution: this.phase === 'reveal' ? this.puzzle.solution : null,
    };
  }

  private start(now: number): void {
    this.puzzle = createQueens(SIZES[Math.min(this.round, SIZES.length - 1)]!, this.context.random);
    this.placed.clear();
    this.solved.clear();
    this.earned.clear();
    this.phase = 'playing';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }
}
