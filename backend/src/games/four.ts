import { FOUR, type FourView, type PairBoard } from '@muvuki/shared';
import { PairsGame } from './pairs.ts';

const { columns, rows } = FOUR;

/** A casa em que a ficha para, ou nulo com a coluna cheia. */
export function landing(cells: readonly number[], column: number): number | null {
  for (let row = rows - 1; row >= 0; row--)
    if (!cells[row * columns + column]) return row * columns + column;
  return null;
}

/** As fichas alinhadas que passam por `cell`. Vazio se não chegam a quatro. */
export function lineAt(cells: readonly number[], cell: number): number[] {
  const mark = cells[cell];
  const found = new Set<number>();
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ] as const) {
    const line = [cell];
    for (const side of [1, -1]) {
      let x = (cell % columns) + dx * side;
      let y = Math.floor(cell / columns) + dy * side;
      while (x >= 0 && x < columns && y >= 0 && y < rows && cells[y * columns + x] === mark) {
        line.push(y * columns + x);
        x += dx * side;
        y += dy * side;
      }
    }
    if (line.length >= 4) for (const item of line) found.add(item);
  }
  return [...found];
}

export class FourGame extends PairsGame<PairBoard> {
  override view(viewer: string | null, now: number): FourView {
    return { id: 'four', ...this.baseView(viewer, now) };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): PairBoard {
    return { ...start, cells: Array<number>(columns * rows).fill(0) };
  }

  /** As colunas com espaço. */
  protected override options({ cells }: PairBoard): number[] {
    return Array.from({ length: columns }, (_, column) => column).filter(
      (column) => landing(cells, column) !== null,
    );
  }

  protected override play(board: PairBoard, option: number): PairBoard {
    const cell = landing(board.cells, option)!;
    const cells = board.cells.with(cell, board.turn + 1);
    const line = lineAt(cells, cell);
    return {
      ...board,
      cells,
      line,
      result: line.length ? board.turn : cells.every(Boolean) ? 'draw' : null,
    };
  }

  /** Vence se der, impede o adversário e, no resto, prefere o meio. */
  protected override bestOption(board: PairBoard, skill: number): number {
    const open = this.options(board);
    const wins = (mark: number) =>
      open.find((column) => {
        const cell = landing(board.cells, column)!;
        return lineAt(board.cells.with(cell, mark), cell).length > 0;
      });
    const own = board.turn + 1;
    const smart = this.chance(skill) ? (wins(own) ?? wins(3 - own)) : undefined;
    if (smart !== undefined) return smart;
    const middle = open.filter((column) => Math.abs(column - 3) <= 1);
    return this.shuffle(middle.length && this.chance(skill) ? middle : open)[0]!;
  }
}
