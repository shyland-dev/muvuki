import { slideTile, type SlideView } from '@muvuki/shared';
import { PuzzleGame } from './puzzle.ts';

/** O lado do tabuleiro em cada rodada. As seguintes repetem o último. */
const SIZES = [3, 3, 4] as const;
/** Quantos movimentos embaralham cada lado. */
const MOVES = { 3: 60, 4: 90 } as const;

interface SlidePuzzle {
  readonly size: number;
  /** A peça de cada casa. 0: o buraco. */
  readonly given: readonly number[];
  readonly solution: readonly number[];
}

/** Embaralha com movimentos válidos, a partir do pronto: sempre tem solução. */
export function createSlide(size: 3 | 4, random: () => number): SlidePuzzle {
  const solution = Array.from({ length: size * size }, (_, cell) => (cell + 1) % (size * size));
  let given: readonly number[] = solution;
  let last = -1;
  for (let move = 0; move < MOVES[size] || given.every((tile, cell) => tile === solution[cell]);) {
    const hole = given.indexOf(0);
    const next = [hole - size, hole + size, hole - 1, hole + 1].filter(
      (cell) => cell !== last && given[cell] && slideTile(size, given, cell) !== given,
    );
    given = slideTile(size, given, next[Math.floor(random() * next.length)]!);
    last = hole;
    move++;
  }
  return { size, given, solution };
}

/** Deslize as peças até ficarem em ordem, com o buraco no fim. */
export class SlideGame extends PuzzleGame<SlidePuzzle> {
  protected override create(round: number): SlidePuzzle {
    return createSlide(SIZES[Math.min(round, SIZES.length - 1)]!, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    const { given } = this.puzzle;
    return values.length === given.length && given.every((tile) => values.includes(tile));
  }

  protected override isSolved(values: readonly number[]): boolean {
    return this.puzzle.solution.every((tile, cell) => tile === values[cell]);
  }

  /** Peças no lugar, sem contar o buraco. */
  protected override count(values: readonly number[]): number {
    const cells = values.length ? values : this.puzzle.given;
    return cells.filter((tile, cell) => tile && tile === this.puzzle.solution[cell]).length;
  }

  protected override isPublic(): boolean {
    return true;
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.given;
  }

  override view(viewer: string | null, now: number): SlideView {
    const { size, given } = this.puzzle;
    return { ...this.base(viewer, now), id: 'slide', size, total: size * size - 1, given };
  }
}
