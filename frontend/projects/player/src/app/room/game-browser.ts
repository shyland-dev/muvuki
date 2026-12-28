import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameIcon, I18n, RoomSocket, SpecialIcon, searchGames } from '@muvuki/client';
import {
  CHOICES,
  GAMES,
  GAME_TAGS,
  HOUSE,
  SPECIAL_VOTES,
  countPlayers,
  type GameTag,
  type PlayerView,
  type RoomView,
  type Vote,
} from '@muvuki/shared';
import { ButtonComponent, InputComponent } from '@shyland-dev/ui';
import {
  GameFilters,
  ORDERS,
  QUICK_FILTERS,
  SIZES,
  type Order,
  type QuickFilter,
  type SizeFilter,
} from './game-filters';

/** O catálogo do salão: busca, filtros, favoritos e o voto. */
@Component({
  selector: 'app-game-browser',
  imports: [ButtonComponent, FormsModule, GameIcon, InputComponent, SpecialIcon],
  templateUrl: './game-browser.html',
  styleUrl: './game-browser.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameBrowser {
  readonly room = input.required<RoomView>();
  readonly you = input.required<PlayerView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly filters = inject(GameFilters);
  protected readonly orders = ORDERS;
  protected readonly search = signal('');
  protected readonly isFiltersOpen = signal(false);
  private readonly browser = viewChild<ElementRef<HTMLElement>>('browser');
  private readonly catalog = computed(() => {
    const favorites = this.socket.favorites();
    const played = new Set(this.room().history.map(({ gameId }) => gameId));
    return this.tally(GAMES).map((game) => ({
      ...game,
      favorites: favorites?.includes(game.id) ?? false,
      now: !game.missing && !game.questions,
      fresh: !played.has(game.id),
    }));
  });
  /** Os que batem com a busca, antes dos filtros. */
  private readonly found = computed(() => {
    const games = new Map(this.catalog().map((game) => [game.id, game]));
    return searchGames(this.search()).map((id) => games.get(id)!);
  });
  protected readonly games = computed(() => {
    const games = this.found().filter((game) => this.filters.passes(game));
    // Na busca, os mais prováveis vêm antes.
    if (this.search().trim() || this.filters.order() === 'suggested') return games;
    const { games: texts, locale } = this.i18n.text();
    return games.sort((a, b) => texts[a.id].name.localeCompare(texts[b.id].name, locale));
  });
  /** Jogos que a busca achou e os filtros escondem. */
  protected readonly hidden = computed(() =>
    this.search().trim() && !this.games().length ? this.found().length : 0,
  );
  /** Cada opção diz quantos jogos sobram com os outros filtros como estão. */
  protected readonly quick = computed(() =>
    QUICK_FILTERS.map((filter) => ({
      filter,
      isActive: this.filters.quick().includes(filter),
      count: this.found().filter((game) => this.filters.passes(game, { quick: filter })).length,
    })).filter(({ filter, isActive }) => isActive || this.isUseful(filter)),
  );
  protected readonly tags = computed(() =>
    GAME_TAGS.map((tag) => ({
      tag,
      isActive: this.filters.tags().includes(tag),
      count: this.found().filter((game) => this.filters.passes(game, { tag })).length,
    })),
  );
  protected readonly sizes = computed(() =>
    SIZES.map((size) => ({
      size,
      isActive: this.filters.size() === size,
      count: this.found().filter((game) => this.filters.passes(game, { size })).length,
    })),
  );
  /** Aleatório e Torneio, separados dos jogos. */
  protected readonly specials = computed(() =>
    this.tally(SPECIAL_VOTES.map((id) => ({ ...CHOICES.find((choice) => choice.id === id)!, id }))),
  );

  private tally<
    T extends { readonly id: Vote; readonly minPlayers: number; readonly humansOnly?: true },
  >(choices: readonly T[]) {
    const online = this.room().players.filter((player) => player.connected);
    return choices.map((choice) => ({
      ...choice,
      missing: Math.max(0, choice.minPlayers - countPlayers(choice, online)),
      /** Perguntas da casa que ainda faltam. */
      questions: choice.id === 'house' ? Math.max(0, HOUSE.min - this.room().houseCount) : 0,
      votes: online.filter((player) => player.vote === choice.id).length,
    }));
  }

  /** Sem perfil não há favoritos, e antes da primeira partida tudo ainda não foi jogado. */
  private isUseful(filter: QuickFilter): boolean {
    if (filter === 'favorites') return this.socket.favorites() !== null;
    return filter === 'now' || this.room().history.length > 0;
  }

  protected quickName(filter: QuickFilter): string {
    const t = this.i18n.text();
    return { favorites: t.favorites, now: t.fitsNow, fresh: t.freshGames }[filter];
  }

  protected sizeName(size: SizeFilter): string {
    const t = this.i18n.text();
    if (size === 'all') return t.all;
    return size === 1 ? t.solo : t.minPlayers(size);
  }

  protected find(text: string): void {
    this.search.set(text);
    this.showFirst();
  }

  protected toggleQuick(filter: QuickFilter): void {
    this.filters.toggleQuick(filter);
    this.showFirst();
  }

  protected toggleTag(tag: GameTag): void {
    this.filters.toggleTag(tag);
    this.showFirst();
  }

  protected setSize(size: SizeFilter): void {
    this.filters.setSize(size);
    this.showFirst();
  }

  protected setOrder(order: Order): void {
    this.filters.setOrder(order);
    this.showFirst();
  }

  protected clearFilters(): void {
    this.filters.clear();
    this.showFirst();
  }

  protected toggleFilters(): void {
    this.isFiltersOpen.update((isOpen) => !isOpen);
    this.showFirst();
  }

  /** A busca acompanha a rolagem: quem mexe nela no meio da lista volta para o primeiro resultado. */
  private showFirst(): void {
    const browser = this.browser()?.nativeElement;
    if (!browser) return;
    const top = parseFloat(getComputedStyle(browser).scrollMarginTop);
    if (browser.getBoundingClientRect().top < top)
      browser.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  protected vote(choice: Vote): void {
    this.socket.send({ type: 'vote', choice });
  }
}
