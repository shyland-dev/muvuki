import type { TableBoard } from '@muvuki/shared';
import { TableGame, columnOf, decode, encode, rowOf, shift, type Position } from './table.ts';

const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [0, 1, 2, 3, 4, 5] as const;
/** Pontos de cada peça. O rei não entra na conta. */
const VALUES = [1, 3, 3, 5, 9, 0];
const BACK = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const; // prettier-ignore
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const; // prettier-ignore
const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const; // prettier-ignore
const AROUND = [...STRAIGHT, ...DIAGONAL];
/** Um bit por roque: rei e dama do primeiro, rei e dama do segundo. */
const ALL_CASTLES = 15;
/** Os roques que se perdem quando algo sai destas casas ou chega nelas. */
const LOST: Readonly<Record<number, number>> = { 63: 1, 56: 2, 60: 3, 7: 4, 0: 8, 4: 12 };

export interface ChessPosition {
  readonly cells: readonly number[];
  readonly castles: number;
  /** A casa que um peão acabou de pular, ou -1. */
  readonly passant: number;
}

type Side = 0 | 1;
const sideOf = (piece: number): Side => (piece > 6 ? 1 : 0);
const kindOf = (piece: number) => (piece - 1) % 6;
const pieceOf = (side: Side, kind: number) => side * 6 + kind + 1;
const forward = (side: Side) => (side ? 1 : -1);

export const START: ChessPosition = {
  cells: [
    ...BACK.map((kind) => pieceOf(1, kind)),
    ...Array<number>(8).fill(pieceOf(1, PAWN)),
    ...Array<number>(32).fill(0),
    ...Array<number>(8).fill(pieceOf(0, PAWN)),
    ...BACK.map((kind) => pieceOf(0, kind)),
  ],
  castles: ALL_CASTLES,
  passant: -1,
};

/** Alguma peça de `by` alcança a casa? */
export function isAttacked(cells: readonly number[], cell: number, by: Side): boolean {
  const has = (at: number, kind: number) => at >= 0 && cells[at] === pieceOf(by, kind);
  for (const dx of [-1, 1]) if (has(shift(cell, dx, -forward(by)), PAWN)) return true;
  if (JUMPS.some(([dx, dy]) => has(shift(cell, dx, dy), KNIGHT))) return true;
  if (AROUND.some(([dx, dy]) => has(shift(cell, dx, dy), KING))) return true;
  for (const [lines, kind] of [
    [STRAIGHT, ROOK],
    [DIAGONAL, BISHOP],
  ] as const)
    for (const [dx, dy] of lines) {
      let at = shift(cell, dx, dy);
      while (at >= 0 && !cells[at]) at = shift(at, dx, dy);
      if (has(at, kind) || has(at, QUEEN)) return true;
    }
  return false;
}

/** Faz o lance sem conferir se ele vale. O peão que chega ao fim vira dama. */
export function movePiece(position: ChessPosition, move: number): ChessPosition {
  const [from, to] = decode(move);
  const cells = [...position.cells];
  const piece = cells[from]!;
  const side = sideOf(piece);
  const kind = kindOf(piece);
  cells[from] = 0;
  cells[to] = piece;
  if (kind === PAWN && to === position.passant) cells[shift(to, 0, -forward(side))] = 0;
  if (kind === PAWN && rowOf(to) % 7 === 0) cells[to] = pieceOf(side, QUEEN);
  if (kind === KING && Math.abs(to - from) === 2) {
    const isShort = to > from;
    cells[isShort ? to + 1 : to - 2] = 0;
    cells[isShort ? to - 1 : to + 1] = pieceOf(side, ROOK);
  }
  return {
    cells,
    castles: position.castles & ~((LOST[from] ?? 0) | (LOST[to] ?? 0)),
    passant: kind === PAWN && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
  };
}

/** Os lances permitidos a `side`. */
export function legalMoves(position: ChessPosition, side: Side): number[] {
  const { cells, castles, passant } = position;
  const rival: Side = side ? 0 : 1;
  const moves: number[] = [];
  const canLand = (to: number) => to >= 0 && (!cells[to] || sideOf(cells[to]!) === rival);
  cells.forEach((piece, from) => {
    if (!piece || sideOf(piece) !== side) return;
    const kind = kindOf(piece);
    if (kind === PAWN) {
      const step = shift(from, 0, forward(side));
      if (step >= 0 && !cells[step]) {
        moves.push(encode(from, step));
        const jump = shift(step, 0, forward(side));
        if (rowOf(from) === (side ? 1 : 6) && !cells[jump]) moves.push(encode(from, jump));
      }
      for (const dx of [-1, 1]) {
        const to = shift(from, dx, forward(side));
        if (to >= 0 && (to === passant || (cells[to] && sideOf(cells[to]!) === rival)))
          moves.push(encode(from, to));
      }
    } else if (kind === KNIGHT || kind === KING) {
      for (const [dx, dy] of kind === KNIGHT ? JUMPS : AROUND) {
        const to = shift(from, dx, dy);
        if (canLand(to)) moves.push(encode(from, to));
      }
    } else {
      const lines = kind === ROOK ? STRAIGHT : kind === BISHOP ? DIAGONAL : AROUND;
      for (const [dx, dy] of lines) {
        let to = shift(from, dx, dy);
        while (canLand(to)) {
          moves.push(encode(from, to));
          if (cells[to]) break;
          to = shift(to, dx, dy);
        }
      }
    }
  });
  const home = side ? 4 : 60;
  const isFree = (...path: number[]) => path.every((cell) => !cells[cell]);
  const isSafe = (...path: number[]) => path.every((cell) => !isAttacked(cells, cell, rival));
  if (castles & (side ? 4 : 1) && isFree(home + 1, home + 2) && isSafe(home, home + 1))
    moves.push(encode(home, home + 2));
  if (castles & (side ? 8 : 2) && isFree(home - 1, home - 2, home - 3) && isSafe(home, home - 1))
    moves.push(encode(home, home - 2));
  return moves.filter((move) => !isInCheck(movePiece(position, move).cells, side));
}

const isInCheck = (cells: readonly number[], side: Side) =>
  isAttacked(cells, cells.indexOf(pieceOf(side, KING)), side ? 0 : 1);

/** Só reis, ou um cavalo ou bispo a mais: ninguém consegue dar mate. */
const isBare = (cells: readonly number[]) => {
  const others = cells.filter((piece) => piece && kindOf(piece) !== KING).map(kindOf);
  return !others.length || (others.length === 1 && [KNIGHT, BISHOP].includes(others[0] as never));
};

/** A posição com os lances de `side`, que joga agora. */
export function describe(position: ChessPosition, side: Side): Position {
  const { cells } = position;
  const legal = legalMoves(position, side);
  const alert = isInCheck(cells, side);
  const totals: [number, number] = [0, 0];
  for (const piece of cells) if (piece) totals[sideOf(piece)] += VALUES[kindOf(piece)]!;
  return {
    cells,
    legal,
    alert,
    totals,
    state: [position.castles, position.passant],
    result: !legal.length ? (alert ? (side ? 0 : 1) : 'draw') : isBare(cells) ? 'draw' : null,
  };
}

export class ChessGame extends TableGame {
  protected override readonly id = 'chess';

  protected override opening(): Position {
    return describe(START, 0);
  }

  protected override follow({ cells, state, turn }: TableBoard, move: number): Position {
    const [castles, passant] = state as [number, number];
    return describe(movePiece({ cells, castles, passant }, move), turn ? 0 : 1);
  }

  protected override rate({ cells, legal, totals, alert }: TableBoard, side: 0 | 1): number {
    let threat = 0;
    for (const move of legal) {
      const [from, to] = decode(move);
      if (!cells[to]) continue;
      const back = isAttacked(cells, to, side) ? VALUES[kindOf(cells[from]!)]! : 0;
      threat = Math.max(threat, VALUES[kindOf(cells[to]!)]! - back);
    }
    // Peças no centro e fora da primeira linha trabalham mais.
    let activity = 0;
    cells.forEach((piece, cell) => {
      if (!piece || sideOf(piece) !== side || kindOf(piece) === KING) return;
      const reach = 3.5 - Math.max(Math.abs(columnOf(cell) - 3.5), Math.abs(rowOf(cell) - 3.5));
      activity += reach * (kindOf(piece) === QUEEN ? 0.02 : 0.1);
    });
    return (totals[side] - totals[side ? 0 : 1] - threat) * 3 + activity + (alert ? 0.4 : 0);
  }
}
