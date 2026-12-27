import { openCells, type PairBoard, type UltimateBoard, type UltimateView } from '@muvuki/shared';
import { PairsGame } from './pairs.ts';

const TIED = 3;
const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;
/** Partidas simuladas por jogada de um robô, divididas entre as casas possíveis. */
const PLAYOUTS = 240;

/** As três casas em linha do mesmo jogador, ou vazio. Serve para os tabuleiros pequenos e para o grande. */
function lineIn(marks: readonly number[]): readonly number[] {
  return (
    LINES.find(
      ([a, b, c]) =>
        marks[a] && marks[a] !== TIED && marks[a] === marks[b] && marks[a] === marks[c],
    ) ?? []
  );
}

/** O tabuleiro depois de quem está na vez marcar `cell`. */
export function place(board: UltimateBoard, cell: number): UltimateBoard {
  const small = Math.floor(cell / 9);
  const mark = board.turn + 1;
  const cells = board.cells.with(cell, mark);
  const area = cells.slice(small * 9, small * 9 + 9);
  const owner = lineIn(area).length ? mark : area.every(Boolean) ? TIED : 0;
  const owners = board.owners.with(small, owner);
  const line = lineIn(owners);
  return {
    ...board,
    cells,
    owners,
    target: owners[cell % 9] ? null : cell % 9,
    last: cell,
    line,
    result: line.length ? board.turn : owners.every(Boolean) ? 'draw' : null,
  };
}

/** Super Jogo da Velha: a casa em que um joga escolhe o tabuleiro pequeno do outro. */
export class UltimateGame extends PairsGame<UltimateBoard> {
  override view(viewer: string | null, now: number): UltimateView {
    return { id: 'ultimate', ...this.baseView(viewer, now) };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): UltimateBoard {
    return {
      ...start,
      cells: Array<number>(81).fill(0),
      owners: Array<number>(9).fill(0),
      target: null,
      last: null,
    };
  }

  protected override options(board: UltimateBoard): readonly number[] {
    return openCells(board);
  }

  protected override play(board: UltimateBoard, option: number): UltimateBoard {
    return place(board, option);
  }

  /** Vence se der. No resto, simula partidas ao acaso e fica com a casa que mais venceu. */
  protected override bestOption(board: UltimateBoard, skill: number): number {
    const open = this.shuffle(openCells(board));
    // No tabuleiro vazio, qualquer começo serve.
    if (!board.moves || !this.chance(skill)) return open[0]!;
    const tries = Math.ceil(PLAYOUTS / open.length);
    let best = { cell: open[0]!, score: -1 };
    for (const cell of open) {
      const next = place(board, cell);
      if (next.result === board.turn) return cell;
      let score = 0;
      for (let attempt = 0; attempt < tries; attempt++) score += this.simulate(next, board.turn);
      if (score > best.score) best = { cell, score };
    }
    return best.cell;
  }

  /** 1 se `player` vence, 0,5 no empate. `board` ainda está com a vez de quem acabou de jogar. */
  private simulate(board: UltimateBoard, player: 0 | 1): number {
    let current = board;
    while (current.result === null) {
      const next: UltimateBoard = { ...current, turn: current.turn ? 0 : 1 };
      const open = openCells(next);
      current = place(next, open[Math.floor(this.context.random() * open.length)]!);
    }
    return current.result === 'draw' ? 0.5 : current.result === player ? 1 : 0;
  }
}
