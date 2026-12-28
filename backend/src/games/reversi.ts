import type { TableBoard } from '@muvuki/shared';
import { TableGame, columnOf, decode, encode, rowOf, shift, type Position } from './table.ts';

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const; // prettier-ignore

type Side = 0 | 1;

/** As peças que viram se `side` jogar na casa. */
export function flips(cells: readonly number[], cell: number, side: Side): number[] {
  if (cells[cell]) return [];
  return AROUND.flatMap(([dx, dy]) => {
    const line: number[] = [];
    let at = shift(cell, dx, dy);
    while (at >= 0 && cells[at] === 2 - side) {
      line.push(at);
      at = shift(at, dx, dy);
    }
    return at >= 0 && cells[at] === side + 1 ? line : [];
  });
}

const spots = (cells: readonly number[], side: Side) =>
  cells.flatMap((_, cell) => (flips(cells, cell, side).length ? [encode(cell, cell)] : []));

/** A posição na vez de `side` ou, se não tiver onde jogar, na do outro. */
export function describe(cells: readonly number[], side: Side): Position & { turn: Side } {
  const rival: Side = side ? 0 : 1;
  const own = spots(cells, side);
  const legal = own.length ? own : spots(cells, rival);
  const count = (mark: number) => cells.filter((piece) => piece === mark).length;
  const totals = [count(1), count(2)] as const;
  const isOver = !legal.length;
  return {
    cells,
    legal,
    alert: !own.length && !isOver,
    totals,
    state: [],
    result: !isOver ? null : totals[0] === totals[1] ? 'draw' : totals[0] > totals[1] ? 0 : 1,
    turn: own.length ? side : rival,
  };
}

export const REVERSI_START: readonly number[] = Array.from({ length: 64 }, (_, cell) =>
  cell === 27 || cell === 36 ? 2 : cell === 28 || cell === 35 ? 1 : 0,
);

/** Cantos não viram nunca, e a casa ao lado de um canto vazio o entrega. */
function worth(cell: number): number {
  const x = Math.min(columnOf(cell), 7 - columnOf(cell));
  const y = Math.min(rowOf(cell), 7 - rowOf(cell));
  if (x + y === 0) return 25;
  if (x <= 1 && y <= 1) return -8;
  return x === 0 || y === 0 ? 4 : 0.5;
}

export class ReversiGame extends TableGame {
  protected override readonly id = 'reversi';

  protected override opening(): Position {
    const { turn: _, ...position } = describe(REVERSI_START, 0);
    return position;
  }

  protected override follow({ cells, turn }: TableBoard, move: number): Position {
    const [, to] = decode(move);
    const next = [...cells];
    for (const cell of [to, ...flips(cells, to, turn)]) next[cell] = turn + 1;
    return describe(next, turn ? 0 : 1);
  }

  /** `describe` já disse de quem é a vez: quem não tem onde jogar passa. */
  protected override nextTurn(board: TableBoard): 0 | 1 {
    return board.turn;
  }

  protected override rate({ cells, legal, turn }: TableBoard, side: 0 | 1): number {
    let total = 0;
    cells.forEach((piece, cell) => {
      if (piece) total += piece === side + 1 ? worth(cell) : -worth(cell);
    });
    const best = Math.max(0, ...legal.map((move) => worth(decode(move)[1])));
    return turn === side ? total + best : total - best - legal.length * 0.3;
  }
}
