import { Injectable, computed, signal } from '@angular/core';
import { GAMES, GAME_TAGS, TAGS_OF, type GameId, type GameTag } from '@muvuki/shared';

const STORAGE_KEY = 'muvuki.filters';

export type SizeFilter = 'all' | number;
/** Os de um toque, sempre à vista. */
export const QUICK_FILTERS = ['favorites', 'now', 'fresh'] as const;
export type QuickFilter = (typeof QUICK_FILTERS)[number];
export const ORDERS = ['suggested', 'name'] as const;
export type Order = (typeof ORDERS)[number];

/** Pelo mínimo de jogadores. */
export const SIZES: readonly SizeFilter[] = [
  'all',
  ...[...new Set(GAMES.map((game) => game.minPlayers))].sort((a, b) => a - b),
];

/** O que os filtros precisam saber de um jogo nesta sala. */
export interface Filterable extends Readonly<Record<QuickFilter, boolean>> {
  readonly id: GameId;
  readonly minPlayers: number;
}

/** Os filtros do salão. Ficam guardados no aparelho e voltam iguais na próxima vez. */
@Injectable({ providedIn: 'root' })
export class GameFilters {
  readonly quick = signal<readonly QuickFilter[]>([]);
  /** Vazio: todas as categorias. */
  readonly tags = signal<readonly GameTag[]>([]);
  readonly size = signal<SizeFilter>('all');
  readonly order = signal<Order>('suggested');
  /** Os escolhidos dentro do painel de filtros. */
  readonly panelCount = computed(() => this.tags().length + Number(this.size() !== 'all'));
  readonly count = computed(() => this.panelCount() + this.quick().length);

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      // Uma versão nova pode ter tirado uma categoria.
      if (Array.isArray(saved?.tags))
        this.tags.set(GAME_TAGS.filter((tag) => saved.tags.includes(tag)));
      if (SIZES.includes(saved?.size)) this.size.set(saved.size);
      if (ORDERS.includes(saved?.order)) this.order.set(saved.order);
      if (Array.isArray(saved?.quick))
        this.quick.set(QUICK_FILTERS.filter((filter) => saved.quick.includes(filter)));
      // Até a v0.50, "dá para jogar agora" era uma das opções de jogadores.
      else if (saved?.size === 'now') this.quick.set(['now']);
    } catch {
      // Sem filtro guardado: mostra tudo.
    }
  }

  toggleQuick(filter: QuickFilter): void {
    this.quick.update((list) =>
      QUICK_FILTERS.filter((item) => (item === filter) !== list.includes(item)),
    );
    this.save();
  }

  toggleTag(tag: GameTag): void {
    this.tags.update((tags) => GAME_TAGS.filter((item) => (item === tag) !== tags.includes(item)));
    this.save();
  }

  setSize(size: SizeFilter): void {
    this.size.set(size);
    this.save();
  }

  setOrder(order: Order): void {
    this.order.set(order);
    this.save();
  }

  /** A ordem fica: ela não esconde nenhum jogo. */
  clear(): void {
    this.quick.set([]);
    this.tags.set([]);
    this.size.set('all');
    this.save();
  }

  /** Se o jogo passa pelos filtros. `trial` troca alguns, para contar quantos sobrariam. */
  passes(
    game: Filterable,
    trial: {
      readonly quick?: QuickFilter;
      readonly tag?: GameTag;
      readonly size?: SizeFilter;
    } = {},
  ): boolean {
    const size = trial.size ?? this.size();
    const tags = trial.tag ? [trial.tag] : this.tags();
    return (
      this.quick().every((filter) => game[filter]) &&
      (!trial.quick || game[trial.quick]) &&
      (size === 'all' || game.minPlayers === size) &&
      (!tags.length || tags.some((tag) => TAGS_OF[game.id].includes(tag)))
    );
  }

  private save(): void {
    const filters = {
      // O que já foi jogado muda de festa para festa: esse filtro não volta sozinho.
      quick: this.quick().filter((filter) => filter !== 'fresh'),
      tags: this.tags(),
      size: this.size(),
      order: this.order(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // Armazenamento bloqueado: o filtro vale só nesta visita.
    }
  }
}
