import type { QueensView } from '@muvuki/shared';
import { shuffle } from './game.ts';
import { PuzzleGame } from './puzzle.ts';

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

/** Uma rainha por linha, coluna e região, sem encostar. */
export class QueensGame extends PuzzleGame<QueensPuzzle> {
  protected override create(round: number): QueensPuzzle {
    return createQueens(SIZES[Math.min(round, SIZES.length - 1)]!, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    const { size } = this.puzzle;
    return values.length <= size && values.every((cell) => cell < size * size);
  }

  protected override isSolved(values: readonly number[]): boolean {
    const { size, solution } = this.puzzle;
    return values.length === size && solution.every((cell) => values.includes(cell));
  }

  protected override count(values: readonly number[]): number {
    return values.length;
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.solution.slice(2);
  }

  override view(viewer: string | null, now: number): QueensView {
    const { size, regions } = this.puzzle;
    return { ...this.base(viewer, now), id: 'queens', size, total: size, regions };
  }
}
