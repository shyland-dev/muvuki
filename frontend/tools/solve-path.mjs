// Resolve o Um Traço Só. O jogo não precisa disto: ele já nasce com uma resposta, que só aparece no fim.

/** Um caminho por todas as casas e pelos números em ordem. */
export function solvePath({ size, numbers }) {
  const total = size * size;
  const near = Array.from({ length: total }, (_, cell) =>
    [
      cell % size ? cell - 1 : -1,
      cell % size < size - 1 ? cell + 1 : -1,
      cell - size,
      cell + size,
    ].filter((other) => other >= 0 && other < total),
  );
  const used = new Set([numbers[0]]);
  const path = [numbers[0]];
  /** Poda: as casas livres continuam ligadas, e só uma pode ser beco sem saída. */
  const isHopeless = (end) => {
    const free = near.findIndex((_, cell) => !used.has(cell));
    if (free < 0) return false;
    const reached = new Set([free]);
    for (const cell of reached)
      for (const other of near[cell]) if (!used.has(other)) reached.add(other);
    if (reached.size !== total - used.size) return true;
    return [...reached].some(
      (cell) =>
        cell !== numbers.at(-1) &&
        near[cell].filter((other) => !used.has(other) || other === end).length < 2,
    );
  };
  const walk = (next) => {
    const end = path.at(-1);
    if (path.length === total) return true;
    if (next === numbers.length || isHopeless(end)) return false;
    for (const cell of near[end]) {
      if (used.has(cell) || (numbers.includes(cell) && cell !== numbers[next])) continue;
      used.add(cell);
      path.push(cell);
      if (walk(cell === numbers[next] ? next + 1 : next)) return true;
      path.pop();
      used.delete(cell);
    }
    return false;
  };
  walk(1);
  return path;
}
