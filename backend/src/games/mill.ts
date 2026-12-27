import type { MillBoard, MillView, PairBoard } from '@muvuki/shared';
import { PairsGame } from './pairs.ts';

const PIECES = 9;
const CELLS = 24;
/** Com tantas peças, a pessoa voa para qualquer casa. */
const FLYING = 3;
/** Sem fim à vista, vence quem tem mais peças. */
const MAX_MOVES = 140;
const LATE_SKILL = 0.5;

type Side = 0 | 1;

const RINGS = [0, 1, 2];
export const MILLS: readonly (readonly number[])[] = [
  ...RINGS.flatMap((ring) =>
    [0, 2, 4, 6].map((from) => [from, from + 1, (from + 2) % 8].map((place) => ring * 8 + place)),
  ),
  ...[1, 3, 5, 7].map((place) => RINGS.map((ring) => ring * 8 + place)),
];
/** As casas ligadas por uma linha. */
export const NEAR: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, cell) =>
  MILLS.flatMap((mill) => {
    const at = mill.indexOf(cell);
    return at < 0 ? [] : [mill[at - 1], mill[at + 1]].filter((other) => other !== undefined);
  }),
);
const encode = (from: number, to: number) => from * 32 + to;
const decode = (step: number) => [Math.floor(step / 32), step % 32] as const;
const other = (side: Side): Side => (side ? 0 : 1);
const cellsOf = (cells: readonly number[], mark: number) =>
  cells.flatMap((value, cell) => (value === mark ? [cell] : []));
const millAt = (cells: readonly number[], cell: number) =>
  MILLS.find((mill) => mill.includes(cell) && mill.every((item) => cells[item] === cells[cell]));

type Position = Pick<MillBoard, 'cells' | 'hands'>;

const modeOf = ({ hands }: Position, side: Side) => (hands[side] ? 'place' : 'move');

function stepsOf({ cells, hands }: Position, side: Side): number[] {
  const empty = cellsOf(cells, 0);
  if (hands[side]) return empty.map((cell) => encode(cell, cell));
  const own = cellsOf(cells, side + 1);
  return own.flatMap((from) =>
    (own.length <= FLYING ? empty : NEAR[from]!.filter((cell) => !cells[cell])).map((to) =>
      encode(from, to),
    ),
  );
}

/** As peças em trilha estão protegidas, a menos que todas estejam. */
export function removable(cells: readonly number[], side: Side): number[] {
  const rivals = cellsOf(cells, other(side) + 1);
  const loose = rivals.filter((cell) => !millAt(cells, cell));
  return loose.length ? loose : rivals;
}

export class MillGame extends PairsGame<MillBoard> {
  override view(viewer: string | null, now: number): MillView {
    return { id: 'mill', ...this.baseView(viewer, now) };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): MillBoard {
    const position: Position = { cells: Array<number>(CELLS).fill(0), hands: [PIECES, PIECES] };
    return {
      ...start,
      ...position,
      mode: 'place',
      steps: stepsOf(position, start.turn),
      last: null,
    };
  }

  protected override options({ steps }: MillBoard): readonly number[] {
    return steps.map((_, index) => index);
  }

  protected override nextTurn({ mode }: MillBoard, turn: Side): Side {
    return mode === 'remove' ? turn : other(turn);
  }

  protected override play(board: MillBoard, option: number): MillBoard {
    const { turn, mode } = board;
    const [from, to] = decode(board.steps[option]!);
    const cells = [...board.cells];
    const hands: [number, number] = [...board.hands];
    if (mode === 'remove') cells[to] = 0;
    else {
      cells[from] = 0;
      cells[to] = turn + 1;
      if (mode === 'place') hands[turn]--;
      const line = millAt(cells, to);
      if (line) {
        const steps = removable(cells, turn).map((cell) => encode(cell, cell));
        if (steps.length)
          return { ...board, cells, hands, mode: 'remove', steps, line, last: [from, to] };
      }
    }
    const next = other(turn);
    const steps = stepsOf({ cells, hands }, next);
    const count = (side: Side) => cellsOf(cells, side + 1).length + hands[side];
    const isOver = count(next) < FLYING || !steps.length;
    const [first, second] = [count(0), count(1)];
    const byCount = first === second ? 'draw' : first > second ? 0 : 1;
    const result = isOver ? turn : board.moves + 1 >= MAX_MOVES ? byCount : null;
    return {
      ...board,
      cells,
      hands,
      mode: modeOf({ cells, hands }, next),
      steps,
      line: [],
      last: mode === 'remove' ? board.last : [from, to],
      result,
    };
  }

  protected override lateOption(board: MillBoard): number {
    return this.bestOption(board, LATE_SKILL);
  }

  /** Um lance à frente: fecha a própria trilha, impede a do outro e guarda lugar para andar. */
  protected override bestOption(board: MillBoard, skill: number): number {
    const noise = (1 - skill) * 8 + 0.4;
    return this.options(board)
      .map((option) => ({
        option,
        value: this.rate(this.play(board, option), board.turn) + this.context.random() * noise,
      }))
      .reduce((best, item) => (item.value > best.value ? item : best)).option;
  }

  private rate(board: MillBoard, side: Side): number {
    if (board.result === side) return 1_000;
    const { cells } = board;
    const value = (who: Side) => {
      const mine = who + 1;
      const almost = MILLS.filter((mill) => {
        const own = mill.filter((cell) => cells[cell] === mine).length;
        return own === 2 && mill.some((cell) => !cells[cell]);
      }).length;
      return cellsOf(cells, mine).length * 6 + almost * 2 + stepsOf(board, who).length * 0.15;
    };
    const rival = other(side);
    // Se o outro fecha uma trilha em seguida, esta posição é ruim.
    const isExposed =
      board.mode !== 'remove' &&
      board.steps.some((step) => {
        const [from, to] = decode(step);
        const next = [...cells];
        next[from] = 0;
        next[to] = rival + 1;
        return !!millAt(next, to);
      });
    return value(side) - value(rival) + (board.mode === 'remove' ? 9 : 0) - (isExposed ? 6 : 0);
  }
}
