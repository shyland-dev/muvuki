import type { MancalaBoard, MancalaView, PairBoard } from '@muvuki/shared';
import { PairsGame } from './pairs.ts';

const PITS = 6;
const SEEDS = 4;
/** O lado de cada um: seis casas e o depósito. */
const SIDE = PITS + 1;
/** Até onde o robô segue as próprias jogadas em sequência. */
const CHAIN = 3;

type Side = 0 | 1;
type Sown = Pick<MancalaBoard, 'cells' | 'last' | 'again' | 'captured' | 'result'>;

/** Semeia a casa, captura e, se um lado esvaziar, recolhe o que sobrou. */
export function sow(before: readonly number[], turn: Side, pit: number): Sown {
  const cells = [...before];
  const store = turn * SIDE + PITS;
  const rivalStore = (turn ? 0 : SIDE) + PITS;
  let at = turn * SIDE + pit;
  let seeds = cells[at]!;
  cells[at] = 0;
  while (seeds) {
    at = (at + 1) % (SIDE * 2);
    if (at === rivalStore) continue;
    cells[at]!++;
    seeds--;
  }
  const facing = 2 * PITS - at;
  const isOwn = at !== store && Math.floor(at / SIDE) === turn;
  let captured = 0;
  if (isOwn && cells[at] === 1 && cells[facing]) {
    captured = cells[facing] + 1;
    cells[at] = 0;
    cells[facing] = 0;
    cells[store]! += captured;
  }
  const sideOf = (side: Side) => cells.slice(side * SIDE, side * SIDE + PITS);
  const isOver = ([0, 1] as const).some((side) => sideOf(side).every((count) => !count));
  if (isOver)
    for (const side of [0, 1] as const) {
      const left = sideOf(side).reduce((sum, count) => sum + count, 0);
      cells.fill(0, side * SIDE, side * SIDE + PITS);
      cells[side * SIDE + PITS]! += left;
    }
  const [first, second] = [cells[PITS]!, cells[SIDE + PITS]!];
  return {
    cells,
    last: at,
    again: !isOver && at === store,
    captured,
    result: !isOver ? null : first === second ? 'draw' : first > second ? 0 : 1,
  };
}

const pitsOf = (cells: readonly number[], turn: Side) =>
  Array.from({ length: PITS }, (_, pit) => pit).filter((pit) => cells[turn * SIDE + pit]);
const lead = (cells: readonly number[], turn: Side) => {
  const difference = cells[PITS]! - cells[SIDE + PITS]!;
  return turn ? -difference : difference;
};

/** O melhor saldo de `turn` jogando agora, com as jogadas extras. */
function reach(cells: readonly number[], turn: Side, depth = CHAIN): number {
  const gains = pitsOf(cells, turn).map((pit) => {
    const next = sow(cells, turn, pit);
    return next.again && depth ? reach(next.cells, turn, depth - 1) : lead(next.cells, turn);
  });
  return gains.length ? Math.max(...gains) : lead(cells, turn);
}

export class MancalaGame extends PairsGame<MancalaBoard> {
  override view(viewer: string | null, now: number): MancalaView {
    return { id: 'mancala', ...this.baseView(viewer, now) };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): MancalaBoard {
    const side = [...Array<number>(PITS).fill(SEEDS), 0];
    return { ...start, cells: [...side, ...side], last: null, again: false, captured: 0 };
  }

  protected override options({ cells, turn }: MancalaBoard): readonly number[] {
    return pitsOf(cells, turn);
  }

  protected override play(board: MancalaBoard, option: number): MancalaBoard {
    return { ...board, ...sow(board.cells, board.turn, option) };
  }

  protected override nextTurn({ again }: MancalaBoard, turn: Side): Side {
    return again ? turn : turn ? 0 : 1;
  }

  /** O próprio saldo menos o que o outro consegue em seguida. Os mais fracos erram a conta. */
  protected override bestOption({ cells, turn }: MancalaBoard, skill: number): number {
    const rival: Side = turn ? 0 : 1;
    const rate = (pit: number) => {
      const next = sow(cells, turn, pit);
      const value = next.again ? reach(next.cells, turn) : -reach(next.cells, rival);
      return value + this.context.random() * ((1 - skill) * 8 + 0.3);
    };
    return pitsOf(cells, turn)
      .map((pit) => ({ pit, value: rate(pit) }))
      .reduce((best, item) => (item.value > best.value ? item : best)).pit;
  }

  protected override lateOption(board: MancalaBoard): number {
    return this.bestOption(board, 0.5);
  }
}
