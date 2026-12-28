import {
  HIGHLIGHT_KINDS,
  type Highlight,
  type HighlightKind,
  type PlayerHighlights,
} from '@muvuki/shared';

type Merge = 'sum' | 'average' | 'min' | 'max';

/** Como juntar as anotações de cada tipo. O padrão é somar. */
const MERGE: Partial<Record<HighlightKind, Merge>> = {
  place: 'min',
  accuracy: 'average',
  reaction: 'min',
  longest: 'max',
  tries: 'average',
  averageTime: 'average',
};
const LOWER_IS_BETTER = new Set<HighlightKind>(['place', 'reaction', 'tries', 'averageTime']);
/** Acontecimentos, não disputas: ninguém é o melhor neles. */
const NOT_A_CONTEST = new Set<HighlightKind>([
  'escaped',
  'caught',
  'guessedWord',
  'foundImpostor',
  'crewWin',
  'emptyHand',
  'cardsLeft',
  'ties',
  'falseStarts',
]);
/** Sempre aparecem: são o motivo principal dos pontos. */
const MAIN = new Set<HighlightKind>(['place', 'gamesWon', 'right', 'majority']);
/** Mais que isso não cabe na linha do placar do painel. */
const SHOWN = 3;

export interface Mark {
  readonly value: number;
  readonly count: number;
  readonly of: number;
}

/** Como as anotações são guardadas em arquivo. */
export type SavedTally = readonly (readonly [
  string,
  readonly (readonly [HighlightKind, Mark])[],
])[];

/** Anota o que cada jogador fez, para o placar explicar os pontos. */
export class Tally {
  private readonly marks = new Map<string, Map<HighlightKind, Mark>>();

  static from(saved: SavedTally): Tally {
    const tally = new Tally();
    for (const [key, marks] of saved)
      for (const [kind, mark] of marks)
        // A versão nova pode não ter mais algum tipo.
        if (HIGHLIGHT_KINDS.includes(kind)) tally.join(key, kind, mark);
    return tally;
  }

  save(): SavedTally {
    return [...this.marks].map(([key, marks]) => [key, [...marks]]);
  }

  /** `of` é o total possível: 1 certa de 1 respondida. */
  add(key: string, kind: HighlightKind, value: number, of = 0): void {
    this.join(key, kind, { value, count: 1, of });
  }

  /** Junta as anotações de um jogo, com a chave de cada jogador trocada por `rename`. */
  merge(other: Tally, rename: (key: string) => string | null): void {
    for (const [from, marks] of other.marks) {
      const key = rename(from);
      if (key !== null) for (const [kind, mark] of marks) this.join(key, kind, mark);
    }
  }

  highlights(playerIds: readonly string[], keyOf = (id: string) => id): PlayerHighlights[] {
    const all = playerIds.map((playerId) => ({
      playerId,
      items: this.itemsOf(keyOf(playerId)),
    }));
    return all.map(({ playerId, items }) => ({
      playerId,
      items: items
        .map((item) => ({ ...item, best: this.isBest(item, all) }))
        .map((item) => ({ item, weight: MAIN.has(item.kind) ? 0 : item.best ? 1 : 2 }))
        .sort((a, b) => a.weight - b.weight)
        .slice(0, SHOWN)
        .map(({ item }) => item),
    }));
  }

  markOf(key: string, kind: HighlightKind): Mark | undefined {
    return this.marks.get(key)?.get(kind);
  }

  valueOf(kind: HighlightKind, mark: Mark): number {
    return MERGE[kind] === 'average' ? mark.value / mark.count : mark.value;
  }

  private join(key: string, kind: HighlightKind, mark: Mark): void {
    let marks = this.marks.get(key);
    if (!marks) this.marks.set(key, (marks = new Map()));
    const old = marks.get(kind);
    const merge = MERGE[kind];
    marks.set(kind, {
      value: !old
        ? mark.value
        : merge === 'min' || merge === 'max'
          ? Math[merge](old.value, mark.value)
          : old.value + mark.value,
      count: (old?.count ?? 0) + mark.count,
      of: (old?.of ?? 0) + mark.of,
    });
  }

  /** Na ordem de `HIGHLIGHT_KINDS`. Zero só aparece quando há um total: "0 de 10". */
  private itemsOf(key: string): Omit<Highlight, 'best'>[] {
    const marks = this.marks.get(key);
    return HIGHLIGHT_KINDS.flatMap((kind) => {
      const mark = marks?.get(kind);
      if (!mark || (!mark.value && !mark.of)) return [];
      return [{ kind, value: Math.round(this.valueOf(kind, mark) * 10) / 10, of: mark.of || null }];
    });
  }

  private isBest(
    { kind, value }: Omit<Highlight, 'best'>,
    all: readonly { items: readonly Omit<Highlight, 'best'>[] }[],
  ): boolean {
    if (NOT_A_CONTEST.has(kind) || !value) return false;
    const values = all.map(({ items }) => items.find((item) => item.kind === kind)?.value ?? null);
    const isWorse = (other: number | null) =>
      other === null || (LOWER_IS_BETTER.has(kind) ? other > value : other < value);
    // Se todos empataram, não é destaque de ninguém.
    return values.some(isWorse) && values.every((other) => other === value || isWorse(other));
  }
}
