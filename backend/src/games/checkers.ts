import type { TableBoard } from '@muvuki/shared';
import { TableGame, columnOf, decode, encode, rowOf, shift, type Position } from './table.ts';

const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const; // prettier-ignore
/** Lances seguidos só de dama e sem captura: empate. */
const IDLE_MOVES = 40;

type Side = 0 | 1;
const sideOf = (piece: number): Side => (piece % 2 ? 0 : 1);
const isKing = (piece: number) => piece > 2;

interface Jump {
  readonly move: number;
  readonly taken: readonly number[];
}

/** Todas as capturas de uma peça, só as que vão até o fim. A peça tomada sai do tabuleiro no final do lance. */
function jumps(cells: readonly number[], from: number): Jump[] {
  const piece = cells[from]!;
  const board = cells.with(from, 0);
  const found: Jump[] = [];
  const search = (at: number, taken: readonly number[]) => {
    let hasMore = false;
    for (const [dx, dy] of DIAGONAL) {
      let over = shift(at, dx, dy);
      while (isKing(piece) && over >= 0 && !board[over]) over = shift(over, dx, dy);
      if (over < 0 || !board[over] || sideOf(board[over]!) === sideOf(piece)) continue;
      if (taken.includes(over)) continue;
      let to = shift(over, dx, dy);
      while (to >= 0 && !board[to]) {
        hasMore = true;
        search(to, [...taken, over]);
        if (!isKing(piece)) break;
        to = shift(to, dx, dy);
      }
    }
    if (!hasMore && taken.length) found.push({ move: encode(from, at), taken });
  };
  search(from, []);
  return found;
}

/** Regras brasileiras: captura obrigatória, para a frente e para trás, sempre a que toma mais peças. */
export function checkersMoves(cells: readonly number[], side: Side): Jump[] {
  const own = cells.flatMap((piece, cell) => (piece && sideOf(piece) === side ? [cell] : []));
  const all = own.flatMap((from) => jumps(cells, from));
  if (all.length) {
    const most = Math.max(...all.map(({ taken }) => taken.length));
    const best = new Map<number, Jump>();
    for (const jump of all)
      if (jump.taken.length === most && !best.has(jump.move)) best.set(jump.move, jump);
    return [...best.values()];
  }
  return own.flatMap((from) => {
    const piece = cells[from]!;
    const moves: Jump[] = [];
    for (const [dx, dy] of DIAGONAL) {
      if (!isKing(piece) && dy !== (side ? 1 : -1)) continue;
      let to = shift(from, dx, dy);
      while (to >= 0 && !cells[to]) {
        moves.push({ move: encode(from, to), taken: [] });
        if (!isKing(piece)) break;
        to = shift(to, dx, dy);
      }
    }
    return moves;
  });
}

/** O tabuleiro depois do lance. Só vira dama quem termina o lance na última linha. */
export function moveChecker(cells: readonly number[], { move, taken }: Jump): number[] {
  const [from, to] = decode(move);
  const piece = cells[from]!;
  const next = [...cells];
  next[from] = 0;
  for (const cell of taken) next[cell] = 0;
  const isHome = rowOf(to) === (sideOf(piece) ? 7 : 0);
  next[to] = isHome && !isKing(piece) ? piece + 2 : piece;
  return next;
}

export const CHECKERS_START: readonly number[] = Array.from({ length: 64 }, (_, cell) =>
  (rowOf(cell) + columnOf(cell)) % 2 === 0 ? 0 : cell < 24 ? 2 : cell >= 40 ? 1 : 0,
);

function describe(cells: readonly number[], side: Side, idle: number): Position {
  const moves = checkersMoves(cells, side);
  const taken = moves[0]?.taken.length ?? 0;
  const count = (owner: Side) => cells.filter((piece) => piece && sideOf(piece) === owner).length;
  return {
    cells,
    legal: moves.map(({ move }) => move),
    alert: taken > 0,
    totals: [count(0), count(1)],
    state: [idle, taken],
    result: !moves.length ? (side ? 0 : 1) : idle >= IDLE_MOVES ? 'draw' : null,
  };
}

export class CheckersGame extends TableGame {
  protected override readonly id = 'checkers';

  protected override opening(): Position {
    return describe(CHECKERS_START, 0, 0);
  }

  protected override follow({ cells, turn, state }: TableBoard, move: number): Position {
    const jump = checkersMoves(cells, turn).find((item) => item.move === move)!;
    const isIdle = !jump.taken.length && isKing(cells[decode(move)[0]]!);
    return describe(moveChecker(cells, jump), turn ? 0 : 1, isIdle ? state[0]! + 1 : 0);
  }

  protected override rate({ cells, state }: TableBoard, side: 0 | 1): number {
    let total = 0;
    cells.forEach((piece, cell) => {
      if (!piece) return;
      const owner = sideOf(piece);
      const steps = owner ? rowOf(cell) : 7 - rowOf(cell);
      const value = isKing(piece) ? 9 : 3 + steps * 0.1;
      total += owner === side ? value : -value;
    });
    return total - state[1]! * 3;
  }
}
