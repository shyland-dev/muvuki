import { Injectable, computed, signal } from '@angular/core';
import { GAMES, GAME_TAGS, TAGS_OF, type GameTag } from '@muvuki/shared';

const STORAGE_KEY = 'muvuki.filters';

export type SizeFilter = 'all' | 'now' | number;

/** Pelo mínimo de jogadores ou só os que cabem em quem está na sala. */
export const SIZES: readonly SizeFilter[] = [
  'all',
  'now',
  ...[...new Set(GAMES.map((game) => game.minPlayers))].sort((a, b) => a - b),
];

/** O filtro do salão. Fica guardado no aparelho e volta igual na próxima vez. */
@Injectable({ providedIn: 'root' })
export class GameFilters {
  /** Vazio: todas as categorias. */
  readonly tags = signal<readonly GameTag[]>([]);
  readonly size = signal<SizeFilter>('all');
  readonly isOpen = signal(false);
  readonly count = computed(() => this.tags().length + (this.size() === 'all' ? 0 : 1));

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      // Uma versão nova pode ter tirado uma categoria.
      if (Array.isArray(saved?.tags))
        this.tags.set(GAME_TAGS.filter((tag) => saved.tags.includes(tag)));
      if (SIZES.includes(saved?.size)) this.size.set(saved.size);
      this.isOpen.set(saved?.isOpen === true);
    } catch {
      // Sem filtro guardado: mostra tudo.
    }
  }

  toggleTag(tag: GameTag): void {
    this.tags.update((tags) => GAME_TAGS.filter((item) => (item === tag) !== tags.includes(item)));
    this.save();
  }

  setSize(size: SizeFilter): void {
    this.size.set(size);
    this.save();
  }

  setOpen(isOpen: boolean): void {
    if (isOpen === this.isOpen()) return;
    this.isOpen.set(isOpen);
    this.save();
  }

  clear(): void {
    this.tags.set([]);
    this.size.set('all');
    this.save();
  }

  hasTag(id: keyof typeof TAGS_OF): boolean {
    const tags = this.tags();
    return !tags.length || tags.some((tag) => TAGS_OF[id].includes(tag));
  }

  private save(): void {
    const filters = { tags: this.tags(), size: this.size(), isOpen: this.isOpen() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // Armazenamento bloqueado: o filtro vale só nesta visita.
    }
  }
}
