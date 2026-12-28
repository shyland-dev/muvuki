import type { SunSign, SunsView } from '@muvuki/shared';
import { shuffle } from './game.ts';
import { PuzzleGame } from './puzzle.ts';

const SIZE = 6;
const CELLS = SIZE * SIZE;
/** Quantos sinais entre casas em cada rodada. As seguintes repetem o último. */
const SIGNS = [14, 11, 8] as const;

export interface SunsPuzzle {
  /** 0 vazia, 1 sol e 2 lua. */
  readonly given: readonly number[];
  readonly signs: readonly SunSign[];
  readonly solution: readonly number[];
}

const otherOf = ({ cell, isRight }: SunSign) => cell + (isRight ? 1 : SIZE);

/** Três de cada por linha e coluna, nunca três iguais seguidos. Casas vazias não contam. */
function isLineValid(line: readonly number[]): boolean {
  if ([1, 2].some((value) => line.filter((cell) => cell === value).length > SIZE / 2)) return false;
  return !line.some((cell, index) => cell && cell === line[index + 1] && cell === line[index + 2]);
}

/** A linha e a coluna de uma casa estão dentro das regras. */
function isPlaceValid(grid: readonly number[], cell: number): boolean {
  const [row, column] = [Math.floor(cell / SIZE), cell % SIZE];
  return (
    isLineValid(grid.slice(row * SIZE, (row + 1) * SIZE)) &&
    isLineValid(Array.from({ length: SIZE }, (_, y) => grid[y * SIZE + column]!))
  );
}

const isSignValid = (grid: readonly number[], sign: SunSign) => {
  const [first, second] = [grid[sign.cell]!, grid[otherOf(sign)]!];
  return !first || !second || (first === second) === sign.isEqual;
};

/** Um tabuleiro completo e dentro de todas as regras. */
export const isSunsSolved = (grid: readonly number[], { given, signs }: SunsPuzzle) =>
  grid.length === CELLS &&
  grid.every((value, cell) => value && (!given[cell] || given[cell] === value)) &&
  grid.every((_, cell) => isPlaceValid(grid, cell)) &&
  signs.every((sign) => isSignValid(grid, sign));

/** Soluções possíveis, até achar `limit`. `order`: qual valor tentar primeiro em cada casa. */
export function solveSuns(
  given: readonly number[],
  signs: readonly SunSign[],
  limit = 2,
  order: (cell: number) => readonly number[] = () => [1, 2],
): number[][] {
  const grid = [...given];
  const found: number[][] = [];
  const near = grid.map((_, cell) =>
    signs.filter((sign) => sign.cell === cell || otherOf(sign) === cell),
  );
  const place = (cell: number): void => {
    if (found.length === limit) return;
    if (cell === CELLS) {
      found.push([...grid]);
      return;
    }
    for (const value of given[cell] ? [given[cell]] : order(cell)) {
      grid[cell] = value;
      if (isPlaceValid(grid, cell) && near[cell]!.every((sign) => isSignValid(grid, sign)))
        place(cell + 1);
    }
    grid[cell] = given[cell]!;
  };
  place(0);
  return found;
}

/** Um tabuleiro com uma solução só: parte dele pronto e apaga as casas que não fazem falta. */
export function createSuns(signCount: number, random: () => number): SunsPuzzle {
  const empty = Array<number>(CELLS).fill(0);
  const [solution] = solveSuns(empty, [], 1, () => shuffle([1, 2], random)) as [number[]];
  const pairs = empty.flatMap((_, cell) => [
    ...(cell % SIZE < SIZE - 1 ? [{ cell, isRight: true }] : []),
    ...(cell < CELLS - SIZE ? [{ cell, isRight: false }] : []),
  ]);
  const signs = shuffle(pairs, random)
    .slice(0, signCount)
    .map((pair) => {
      const other = otherOf({ ...pair, isEqual: true });
      return { ...pair, isEqual: solution[pair.cell] === solution[other] };
    });
  const given = [...solution];
  for (const cell of shuffle([...empty.keys()], random)) {
    given[cell] = 0;
    if (solveSuns(given, signs).length > 1) given[cell] = solution[cell]!;
  }
  return { given, signs, solution };
}

/** Sol e Lua: três de cada por linha e coluna, sem três seguidos. `=` pede iguais, e `×`, diferentes. */
export class SunsGame extends PuzzleGame<SunsPuzzle> {
  protected override create(round: number): SunsPuzzle {
    return createSuns(SIGNS[Math.min(round, SIGNS.length - 1)]!, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    return values.length === CELLS && values.every((value) => value <= 2);
  }

  protected override isSolved(values: readonly number[]): boolean {
    return isSunsSolved(values, this.puzzle);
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

  override view(viewer: string | null, now: number): SunsView {
    const { given, signs } = this.puzzle;
    return { ...this.base(viewer, now), id: 'suns', size: SIZE, total: CELLS, given, signs };
  }
}
