import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PlayerChip, buildQr, gameInfo } from '@muvuki/client';
import { GAMES, LIMITS, type RoomView } from '@muvuki/shared';
import { CardComponent } from '@shyland-dev/ui';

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
  protected readonly hint = computed(() => {
    const { players, selectedGame } = this.room();
    if (!players.length) return 'Esperando o primeiro jogador. Quem entrar primeiro vira o dono.';
    if (!selectedGame) return 'Votem no próximo jogo pelo celular.';
    const { name, description } = gameInfo(selectedGame);
    return `${name}: ${description} Quando todos derem ready, começa.`;
  });
}
