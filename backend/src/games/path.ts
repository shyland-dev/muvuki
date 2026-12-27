import type { PathView } from '@muvuki/shared';
import { PuzzleGame } from './puzzle.ts';

/** Lado e quantos números em cada rodada. As seguintes repetem o último. */
const LEVELS = [
  { size: 5, numbers: 6 },
  { size: 6, numbers: 8 },
  { size: 7, numbers: 10 },
] as const;

export interface PathPuzzle {
  readonly size: number;
  /** A casa de cada número, em ordem. O caminho começa no primeiro e acaba no último. */
  readonly numbers: readonly number[];
  readonly solution: readonly number[];
}

const isNear = (one: number, other: number, size: number) =>
  Math.abs((one % size) - (other % size)) +
    Math.abs(Math.floor(one / size) - Math.floor(other / size)) ===
  1;

/** Passa por todas as casas, uma vez em cada, e pelos números em ordem. Qualquer caminho assim vale. */
export function isPathSolved(cells: readonly number[], { size, numbers }: PathPuzzle): boolean {
  return (
    cells.length === size * size &&
    new Set(cells).size === cells.length &&
    cells[0] === numbers[0] &&
    cells.at(-1) === numbers.at(-1) &&
    cells.every((cell, index) => !index || isNear(cells[index - 1]!, cell, size)) &&
    numbers.every(
      (cell, index) => !index || cells.indexOf(numbers[index - 1]!) < cells.indexOf(cell),
    )
  );
}

/** Começa em zigue-zague e embaralha: liga a ponta a uma casa vizinha e inverte o que ficou depois dela. */
export function createPath(size: number, count: number, random: () => number): PathPuzzle {
  let path = Array.from({ length: size * size }, (_, index) => {
    const row = Math.floor(index / size);
    return row * size + (row % 2 ? size - 1 - (index % size) : index % size);
  });
  for (let step = 0; step < size * size * 20; step++) {
    if (random() < 0.5) path.reverse();
    const end = path.at(-1)!;
    const near = path.flatMap((cell, index) =>
      index < path.length - 2 && isNear(cell, end, size) ? [index] : [],
    );
    const from = near[Math.floor(random() * near.length)];
    if (from !== undefined) path = [...path.slice(0, from + 1), ...path.slice(from + 1).reverse()];
  }
  // Espalhados, com um pouco de sorte no lugar exato.
  const gap = (path.length - 1) / (count - 1);
  const numbers = Array.from({ length: count }, (_, index) => {
    const isEnd = index === 0 || index === count - 1;
    return path[Math.round(gap * (index + (isEnd ? 0 : random() * 0.6 - 0.3)))]!;
  });
  return { size, numbers, solution: path };
}

/** Caminho: um traço só, por todas as casas e pelos números em ordem. */
export class PathGame extends PuzzleGame<PathPuzzle> {
  protected override create(round: number): PathPuzzle {
    const { size, numbers } = LEVELS[Math.min(round, LEVELS.length - 1)]!;
    return createPath(size, numbers, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    const total = this.puzzle.size ** 2;
    return values.length <= total && values.every((cell) => cell < total);
  }

  protected override isSolved(values: readonly number[]): boolean {
    return isPathSolved(values, this.puzzle);
  }

  protected override count(values: readonly number[]): number {
    return values.length;
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.solution.slice(0, -5);
  }

  override view(viewer: string | null, now: number): PathView {
    const { size, numbers } = this.puzzle;
    return { ...this.base(viewer, now), id: 'path', size, total: size ** 2, numbers };
  }
}
