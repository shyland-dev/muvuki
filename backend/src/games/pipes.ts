import { PIPE_SIDES, turnPipe, wetPipes, type PipesView } from '@muvuki/shared';
import { shuffle } from './game.ts';
import { PuzzleGame } from './puzzle.ts';

/** O lado do tabuleiro em cada rodada. As seguintes repetem o último. */
const SIZES = [5, 6, 7] as const;

interface PipesPuzzle {
  readonly size: number;
  /** As bocas de cada cano, já girado. */
  readonly pipes: readonly number[];
  /** Quantos quartos de volta cada um precisa. */
  readonly solution: readonly number[];
}

/** A água chega a todos e não vaza: cada boca encontra outra. */
export const isPipesSolved = (size: number, pipes: readonly number[]) =>
  wetPipes(size, pipes).length === size * size && !hasLeak(size, pipes);

function hasLeak(size: number, pipes: readonly number[]): boolean {
  return pipes.some((pipe, cell) =>
    PIPE_SIDES.some(({ bit, back, dx, dy }) => {
      if (!(pipe & bit)) return false;
      const [x, y] = [(cell % size) + dx, Math.floor(cell / size) + dy];
      return x < 0 || y < 0 || x >= size || y >= size || !(pipes[y * size + x]! & back);
    }),
  );
}

/** Os giros que resolvem o tabuleiro, casa por casa. Serve para os testes, que não veem a resposta. */
export function solvePipes(size: number, pipes: readonly number[]): readonly number[] | null {
  const turns: number[] = [];
  const turned: number[] = [];
  const place = (cell: number): boolean => {
    if (cell === pipes.length) return isPipesSolved(size, turned);
    const [x, y] = [cell % size, Math.floor(cell / size)];
    for (let turn = 0; turn < 4; turn++) {
      const pipe = turnPipe(pipes[cell]!, turn);
      const up = y > 0 && !!(turned[cell - size]! & 4);
      const left = x > 0 && !!(turned[cell - 1]! & 2);
      if (!!(pipe & 1) !== up || !!(pipe & 8) !== left) continue;
      if ((pipe & 2 && x === size - 1) || (pipe & 4 && y === size - 1)) continue;
      turns[cell] = turn;
      turned[cell] = pipe;
      if (place(cell + 1)) return true;
    }
    return false;
  };
  return place(0) ? turns : null;
}

/** Uma árvore sorteada a partir do meio, com cada cano girado ao acaso. */
export function createPipes(size: number, random: () => number): PipesPuzzle {
  const open = Array<number>(size * size).fill(0);
  const middle = Math.floor(open.length / 2);
  const reached = [middle];
  while (reached.length < open.length) {
    // Os últimos primeiro: caminhos compridos, e não uma estrela em volta do meio.
    const from = reached.at(-1 - Math.floor(random() * Math.min(3, reached.length)))!;
    const ways = PIPE_SIDES.flatMap((side) => {
      const [x, y] = [(from % size) + side.dx, Math.floor(from / size) + side.dy];
      const to = y * size + x;
      return x < 0 || y < 0 || x >= size || y >= size || open[to] ? [] : [{ ...side, to }];
    });
    const [way] = shuffle(ways, random);
    if (!way) {
      // Beco sem saída: volta para a frente da fila e tenta de outro lugar.
      reached.unshift(...reached.splice(reached.indexOf(from), 1));
      continue;
    }
    open[from]! |= way.bit;
    open[way.to]! |= way.back;
    reached.push(way.to);
  }
  const solution = open.map(() => Math.floor(random() * 4));
  // Girar o que falta para completar a volta desfaz a solução.
  const pipes = open.map((pipe, cell) => turnPipe(pipe, 4 - solution[cell]!));
  return isPipesSolved(size, pipes) ? createPipes(size, random) : { size, pipes, solution };
}

/** Gire os canos até a água chegar a todos, sem vazar. */
export class PipesGame extends PuzzleGame<PipesPuzzle> {
  protected override create(round: number): PipesPuzzle {
    return createPipes(SIZES[Math.min(round, SIZES.length - 1)]!, this.context.random);
  }

  protected override fits(values: readonly number[]): boolean {
    return values.length === this.puzzle.pipes.length && values.every((value) => value < 4);
  }

  protected override isSolved(values: readonly number[]): boolean {
    return isPipesSolved(this.puzzle.size, this.turned(values));
  }

  protected override count(values: readonly number[]): number {
    return wetPipes(this.puzzle.size, this.turned(values)).length;
  }

  protected override filled(values: readonly number[]): readonly number[] {
    const wet = new Set(wetPipes(this.puzzle.size, this.turned(values)));
    return this.puzzle.pipes.map((_, cell) => +wet.has(cell));
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.solution.map((turns, cell) => (cell ? turns : (turns + 1) % 4));
  }

  override view(viewer: string | null, now: number): PipesView {
    const { size, pipes } = this.puzzle;
    return { ...this.base(viewer, now), id: 'pipes', size, total: size * size, pipes };
  }

  private turned(turns: readonly number[]): readonly number[] {
    return this.puzzle.pipes.map((pipe, cell) => turnPipe(pipe, turns[cell] ?? 0));
  }
}
