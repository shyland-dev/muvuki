import { FLASK_LEVELS, isFlaskDone, pourFlask, type FlasksView } from '@muvuki/shared';
import { PuzzleGame } from './puzzle.ts';

/** Quantas cores em cada rodada. As seguintes repetem o último. */
const COLORS = [4, 5, 6] as const;
/** Frascos que começam vazios, para dar espaço de manobra. */
const SPARE = 2;
/** Passou disso sem achar a saída, sorteia outro: os que têm solução quase sempre a mostram bem antes. */
const MAX_STATES = 5_000;

interface FlasksPuzzle {
  readonly colors: number;
  /** A cor de cada nível, de baixo para cima, frasco por frasco. 0: vazio. */
  readonly given: readonly number[];
  readonly solution: readonly number[];
}

const flasksOf = (cells: readonly number[]): readonly (readonly number[])[] =>
  Array.from({ length: cells.length / FLASK_LEVELS }, (_, flask) =>
    cells.slice(flask * FLASK_LEVELS, (flask + 1) * FLASK_LEVELS),
  );

const isEveryFlaskReady = (cells: readonly number[]): boolean =>
  flasksOf(cells).every((flask) => !flask[0] || isFlaskDone(flask));

/** O tabuleiro pronto a que se chega despejando a partir de `given`. Nulo se não achou nenhum. */
export function solveFlasks(given: readonly number[]): readonly number[] | null {
  // A ordem dos frascos não importa: trocar dois de lugar é o mesmo estado.
  const keyOf = (cells: readonly number[]) => flasksOf(cells).map(String).sort().join('|');
  const seen = new Set([keyOf(given)]);
  const stack = [given];
  while (stack.length && seen.size < MAX_STATES) {
    const cells = stack.pop()!;
    if (isEveryFlaskReady(cells)) return cells;
    const count = cells.length / FLASK_LEVELS;
    for (let from = 0; from < count; from++)
      for (let to = 0; to < count; to++) {
        const next = pourFlask(cells, from, to);
        const key = keyOf(next);
        if (seen.has(key)) continue;
        seen.add(key);
        stack.push(next);
      }
  }
  return null;
}

export function createFlasks(colors: number, random: () => number): FlasksPuzzle {
  for (;;) {
    const liquids = Array.from(
      { length: colors * FLASK_LEVELS },
      (_, index) => 1 + (index % colors),
    );
    for (let index = liquids.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [liquids[index], liquids[other]] = [liquids[other]!, liquids[index]!];
    }
    const given = [...liquids, ...Array<number>(SPARE * FLASK_LEVELS).fill(0)];
    if (flasksOf(given).some(isFlaskDone)) continue;
    const solution = solveFlasks(given);
    if (solution) return { colors, given, solution };
  }
}

/** Despeje os líquidos até cada frasco ter uma cor só. */
export class FlasksGame extends PuzzleGame<FlasksPuzzle> {
  protected override create(round: number): FlasksPuzzle {
    return createFlasks(COLORS[Math.min(round, COLORS.length - 1)]!, this.context.random);
  }

  /** Os mesmos líquidos, e nenhum flutuando sobre um nível vazio. */
  protected override fits(values: readonly number[]): boolean {
    const { given } = this.puzzle;
    const sorted = (cells: readonly number[]) => String([...cells].sort((a, b) => a - b));
    return (
      values.length === given.length &&
      sorted(values) === sorted(given) &&
      flasksOf(values).every((flask) =>
        flask.every((color, level) => !color || level === 0 || flask[level - 1]),
      )
    );
  }

  protected override isSolved(values: readonly number[]): boolean {
    return isEveryFlaskReady(values);
  }

  /** Frascos cheios de uma cor só. */
  protected override count(values: readonly number[]): number {
    return flasksOf(values).filter(isFlaskDone).length;
  }

  protected override isPublic(): boolean {
    return true;
  }

  protected override unfinished(): readonly number[] {
    return this.puzzle.given;
  }

  override view(viewer: string | null, now: number): FlasksView {
    const { colors, given } = this.puzzle;
    return { ...this.base(viewer, now), id: 'flasks', size: colors, total: colors, given };
  }
}
