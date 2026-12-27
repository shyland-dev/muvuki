import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { GameIcon, Logo, Elapsed, I18n, PlayerChip, buildQr } from '@muvuki/client';
import { CHOICES, GAMES, HOUSE, LIMITS, countPlayers, type RoomView } from '@muvuki/shared';
import { CardComponent } from '@shyland-dev/ui';

/** Jogos por página do mostruário: uma linha só, para a tela não crescer com o catálogo. */
const PAGE_SIZE = 4;
const PAGE_MS = 5_000;

@Component({
  selector: 'app-lobby',
  imports: [GameIcon, Logo, CardComponent, Elapsed, PlayerChip],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lobby {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly gameCount = GAMES.length;
  protected readonly maxPlayers = LIMITS.playersPerRoom;
  protected readonly address = `${location.host}/play`;
  private readonly code = computed(() => this.room().code);
  protected readonly qr = computed(() => buildQr(`${location.origin}/play/${this.code()}`));
  protected readonly online = computed(
    () => this.room().players.filter((player) => player.connected).length,
  );
  private readonly games = computed(() =>
    CHOICES.map((game) => ({
      ...game,
      available:
        countPlayers(game, this.room().players) >= game.minPlayers &&
        (game.id !== 'house' || this.room().houseCount >= HOUSE.min),
      voters: this.room().players.filter((player) => player.connected && player.vote === game.id),
    })),
  );
  /** Jogos com voto ficam fixos, do mais votado para o menos. O escolhido vem primeiro. */
  private readonly voted = computed(() => {
    const { leadingVote } = this.room();
    const weight = ({ id, voters }: { id: string; voters: readonly unknown[] }) =>
      voters.length + (id === leadingVote ? 0.5 : 0);
    return this.games()
      .filter((game) => game.voters.length)
      .sort((a, b) => weight(b) - weight(a));
  });
  /** Com mais votados do que lugares, todos aparecem em cartões menores. */
  protected readonly compact = computed(() => this.voted().length > PAGE_SIZE);
  /** Os outros jogos passam nos lugares que sobram. */
  private readonly free = computed(() => Math.max(0, PAGE_SIZE - this.voted().length));
  protected readonly pages = computed(() => {
    const others = CHOICES.length - this.voted().length;
    return Array.from({ length: this.free() && Math.ceil(others / this.free()) }, (_, i) => i);
  });
  private readonly turn = signal(0);
  protected readonly current = computed(() => this.turn() % (this.pages().length || 1));
  protected readonly showcase = computed(() => {
    const start = this.current() * this.free();
    const others = this.games().filter((game) => !game.voters.length);
    return [...this.voted(), ...others.slice(start, start + this.free())];
  });
  protected readonly hint = computed(() => {
    const { players, leadingVote } = this.room();
    const { games, hintEmpty, hintReady, hintVote } = this.i18n.text();
    if (!players.length) return hintEmpty;
    if (!leadingVote) return hintVote;
    const { name, description } = games[leadingVote];
    return `${name}: ${description} ${hintReady}`;
  });

  constructor() {
    const timer = setInterval(() => this.turn.update((turn) => turn + 1), PAGE_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
