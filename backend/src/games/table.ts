import { TABLE_MOVES, type PairBoard, type TableBoard, type TableView } from '@muvuki/shared';
import { PairsGame } from './pairs.ts';

/** O que cada jogo de tabuleiro diz de uma posição. */
export type Position = Pick<TableBoard, 'cells' | 'legal' | 'alert' | 'totals' | 'state'> & {
  readonly result?: TableBoard['result'];
};

export const encode = (from: number, to: number) => from * 64 + to;
export const decode = (move: number) => [Math.floor(move / 64), move % 64] as const;

export const rowOf = (cell: number) => cell >> 3;
export const columnOf = (cell: number) => cell & 7;
/** A casa a `dx` colunas e `dy` linhas, ou -1 fora do tabuleiro. */
export function shift(cell: number, dx: number, dy: number): number {
  const x = columnOf(cell) + dx;
  const y = rowOf(cell) + dy;
  return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
}

/** Tempo esgotado: um lance razoável. Um sorteado entregaria a partida. */
const LATE_SKILL = 0.5;

/** Xadrez, Damas e Reversi, sobre os duelos simultâneos. */
export abstract class TableGame extends PairsGame<TableBoard> {
  protected abstract readonly id: TableView['id'];
  protected abstract opening(): Position;
  /** A posição depois do lance, já com os lances de quem joga em seguida. */
  protected abstract follow(board: TableBoard, move: number): Position;
  /** Quanto a posição, já na vez do outro, vale para `side`. */
  protected abstract rate(board: TableBoard, side: 0 | 1): number;

  override view(viewer: string | null, now: number): TableView {
    return { id: this.id, ...this.baseView(viewer, now) };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): TableBoard {
    return { ...start, ...this.opening(), last: null, result: null };
  }

  protected override options({ legal }: TableBoard): readonly number[] {
    return legal.map((_, index) => index);
  }

  protected override play(board: TableBoard, option: number): TableBoard {
    const move = board.legal[option]!;
    const next = this.follow(board, move);
    const [first, second] = next.totals;
    const byTotals = first === second ? 'draw' : first > second ? 0 : 1;
    const isLast = board.moves + 1 >= TABLE_MOVES;
    return {
      ...board,
      ...next,
      last: decode(move),
      result: next.result ?? (isLast ? byTotals : null),
    };
  }

  protected override lateOption(board: TableBoard): number {
    return this.bestOption(board, LATE_SKILL);
  }

  /** Olha um lance à frente e o que o outro pode tomar em seguida. Os mais fracos erram a conta. */
  protected override bestOption(board: TableBoard, skill: number): number {
    const noise = (1 - skill) * 6 + 0.3;
    let best = 0;
    let bestRate = -Infinity;
    for (const option of this.options(board)) {
      const next = this.play(board, option);
      const rate =
        next.result === board.turn
          ? 1_000
          : (next.result === 'draw' ? 0 : this.rate(next, board.turn)) +
            this.context.random() * noise;
      if (rate > bestRate) {
        bestRate = rate;
        best = option;
      }
    }
    return best;
  }
}
