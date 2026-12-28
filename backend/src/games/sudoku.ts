import type { SudokuView } from '@muvuki/shared';
import { shuffle } from './game.ts';
import { PuzzleGame } from './puzzle.ts';

const SIZE = 6;
const CELLS = SIZE * SIZE;
/** Os blocos têm duas linhas e três colunas. */
const BLOCK = { rows: 2, columns: 3 } as const;
const DIGITS = [1, 2, 3, 4, 5, 6];
/** Quantos números vêm prontos em cada rodada. As seguintes repetem o último. */
const GIVEN = [18, 14, 11] as const;

export interface SudokuPuzzle {
  /** 0: vazia. */
  readonly given: readonly number[];
  readonly solution: readonly number[];
}

const blockOf = (cell: number) =>
  Math.floor(Math.floor(cell / SIZE) / BLOCK.rows) * BLOCK.rows +
  Math.floor((cell % SIZE) / BLOCK.columns);

/** As casas que não podem repetir o número de cada uma. */
const RIVALS = Array.from({ length: CELLS }, (_, cell) =>
  Array.from({ length: CELLS }, (_, other) => other).filter(
    (other) =>
      other !== cell &&
      (other % SIZE === cell % SIZE ||
        Math.floor(other / SIZE) === Math.floor(cell / SIZE) ||
        blockOf(other) === blockOf(cell)),
  ),
);

const fitsAt = (grid: readonly number[], cell: number, value: number) =>
  RIVALS[cell]!.every((other) => grid[other] !== value);

export const isSudokuSolved = (grid: readonly number[], { given }: Pick<SudokuPuzzle, 'given'>) =>
  grid.length === CELLS &&
  grid.every(
    (value, cell) => value && fitsAt(grid, cell, value) && (!given[cell] || given[cell] === value),
  );

/** Soluções possíveis, até achar `limit`. Começa sempre pela casa com menos opções. */
export function solveSudoku(
  given: readonly number[],
  limit = 2,
  order: () => readonly number[] = () => DIGITS,
): number[][] {
  const grid = [...given];
  const found: number[][] = [];
  const place = (): void => {
    let best = -1;
    let options: number[] = [];
    for (const [cell, value] of grid.entries()) {
      if (value) continue;
      const free = order().filter((digit) => fitsAt(grid, cell, digit));
      if (best >= 0 && free.length >= options.length) continue;
      best = cell;
      options = free;
    }
    if (best < 0) {
      found.push([...grid]);
      return;
    }
    for (const digit of options) {
      grid[best] = digit;
      place();
      if (found.length === limit) break;
    }
    grid[best] = 0;
  };
  place();
  return found;
}

/** Um tabuleiro com uma solução só: parte dele pronto e apaga até sobrarem perto de `count` números. */
export function createSudoku(count: number, random: () => number): SudokuPuzzle {
  const empty = Array<number>(CELLS).fill(0);
  const [solution] = solveSudoku(empty, 1, () => shuffle(DIGITS, random)) as [number[]];
  const given = [...solution];
  let left = CELLS;
  for (const cell of shuffle([...empty.keys()], random)) {
    if (left === count) break;
    given[cell] = 0;
    if (solveSudoku(given).length > 1) given[cell] = solution[cell]!;
    else left--;
  }
  return { given, solution };
}

/** Sudoku de 1 a 6: o de sempre em um tamanho que cabe em uma festa. */
export class SudokuGame extends PuzzleGame<SudokuPuzzle> {
  protected override create(round: number): SudokuPuzzle {
    return createSudoku(GIVEN[Math.min(round, GIVEN.length - 1)]!, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    return values.length === CELLS && values.every((value) => value <= SIZE);
  }

  protected override isSolved(values: readonly number[]): boolean {
    return isSudokuSolved(values, this.puzzle);
  }

  protected override count(values: readonly number[]): number {
    return (values.length ? values : this.puzzle.given).filter(Boolean).length;
  }

  protected override filled(values: readonly number[]): readonly number[] {
    return values.map((value) => +!!value);
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.solution.map((value, cell) => (cell < CELLS - 4 ? value : 0));
  }

  override view(viewer: string | null, now: number): SudokuView {
    const { given } = this.puzzle;
    return { ...this.base(viewer, now), id: 'sudoku', size: SIZE, total: CELLS, given };
  }
}
