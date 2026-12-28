import type { PathView, QueensView, SudokuView, SunsView } from '@muvuki/shared';

/** Rainhas que se atacam. */
export function wrongQueens({ size, regions }: QueensView, queens: readonly number[]): number[] {
  return queens.filter((cell) =>
    queens.some((other) => {
      if (other === cell) return false;
      const across = Math.abs((other % size) - (cell % size));
      const down = Math.abs(Math.floor(other / size) - Math.floor(cell / size));
      return !across || !down || (across === 1 && down === 1) || regions[other] === regions[cell];
    }),
  );
}

/** Números que se repetem na linha, na coluna ou no bloco de duas linhas e três colunas. */
export function wrongSudoku({ size }: SudokuView, cells: readonly number[]): number[] {
  const rowOf = (cell: number) => Math.floor(cell / size);
  const blockOf = (cell: number) => Math.floor(rowOf(cell) / 2) * 2 + Math.floor((cell % size) / 3);
  return [...cells.keys()].filter((cell) =>
    cells.some(
      (value, other) =>
        value &&
        value === cells[cell] &&
        other !== cell &&
        (rowOf(other) === rowOf(cell) ||
          other % size === cell % size ||
          blockOf(other) === blockOf(cell)),
    ),
  );
}

/** Casas que já quebram alguma regra do Sol e Lua: três seguidas, mais da metade da linha ou um sinal. */
export function wrongSuns({ size, signs }: SunsView, cells: readonly number[]): number[] {
  const wrong = new Set<number>();
  const sides = Array.from({ length: size }, (_, index) => index);
  const lines = sides.flatMap((line) => [
    sides.map((index) => line * size + index),
    sides.map((index) => index * size + line),
  ]);
  for (const line of lines) {
    for (const value of [1, 2]) {
      const same = line.filter((cell) => cells[cell] === value);
      if (same.length > size / 2) for (const cell of same) wrong.add(cell);
    }
    for (let index = 0; index + 2 < size; index++) {
      const three = line.slice(index, index + 3);
      if (cells[three[0]!] && three.every((cell) => cells[cell] === cells[three[0]!]))
        for (const cell of three) wrong.add(cell);
    }
  }
  for (const { cell, isRight, isEqual } of signs) {
    const other = cell + (isRight ? 1 : size);
    if (cells[cell] && cells[other] && (cells[cell] === cells[other]) !== isEqual)
      for (const one of [cell, other]) wrong.add(one);
  }
  return [...wrong];
}

/** O traço depois de o dedo chegar a `cell`: avança para uma vizinha livre ou volta até onde já passou. */
export function stepPath(
  { size, numbers }: Pick<PathView, 'size' | 'numbers'>,
  path: readonly number[],
  cell: number,
): readonly number[] {
  const place = path.indexOf(cell);
  if (place >= 0) return place === path.length - 1 ? path : path.slice(0, place + 1);
  const last = path[path.length - 1]!;
  const distance =
    Math.abs((last % size) - (cell % size)) +
    Math.abs(Math.floor(last / size) - Math.floor(cell / size));
  const next = numbers.find((number) => !path.includes(number));
  // Os números só valem em ordem, e nada vem depois do último.
  const isBlocked = next === undefined || (numbers.includes(cell) && cell !== next);
  return distance !== 1 || isBlocked ? path : [...path, cell];
}
