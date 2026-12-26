import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { PlayerChip, buildQr, gameInfo } from '@muvuki/client';
import { GAMES, LIMITS, type RoomView } from '@muvuki/shared';
import { CardComponent } from '@shyland-dev/ui';

/** Jogos por página do mostruário: uma linha só, para a tela não crescer com o catálogo. */
const PAGE_SIZE = 4;
const PAGE_MS = 5_000;

@Component({
  selector: 'app-lobby',
  imports: [CardComponent, PlayerChip],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lobby {
  readonly room = input.required<RoomView>();
  protected readonly maxPlayers = LIMITS.playersPerRoom;
  protected readonly address = `${location.host}/play`;
  private readonly code = computed(() => this.room().code);
  protected readonly qr = computed(() => buildQr(`${location.origin}/play/${this.code()}`));
  protected readonly online = computed(
    () => this.room().players.filter((player) => player.connected).length,
  );
  protected readonly games = computed(() =>
    GAMES.map((game) => ({
      ...game,
      available: this.online() >= game.minPlayers,
      votes: this.room().players.filter((player) => player.connected && player.vote === game.id)
        .length,
    })),
  );
  protected readonly pages = Array.from(
    { length: Math.ceil(GAMES.length / PAGE_SIZE) },
    (_, index) => index,
  );
  protected readonly current = signal(0);
  protected readonly showcase = computed(() => {
    const start = this.current() * PAGE_SIZE;
    return this.games().slice(start, start + PAGE_SIZE);
  });
  protected readonly hint = computed(() => {
    const { players, selectedGame } = this.room();
    if (!players.length) return 'Esperando o primeiro jogador. Quem entrar primeiro vira o dono.';
    if (!selectedGame) return 'Votem no próximo jogo pelo celular.';
    const { name, description } = gameInfo(selectedGame);
    return `${name}: ${description} Quando todos derem ready, começa.`;
  });

  constructor() {
    const next = () => this.current.update((page) => (page + 1) % this.pages.length);
    const timer = setInterval(next, PAGE_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
