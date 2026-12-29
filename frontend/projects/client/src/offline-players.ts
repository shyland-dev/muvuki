import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Elapsed } from './elapsed';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';

/** Quem caiu e quanto falta para perder a vaga, no topo do painel entre o título e o relógio. */
@Component({
  selector: 'mv-offline-players',
  imports: [Elapsed, PlayerChip],
  template: `
    @if (players().length) {
      <p role="status">
        {{ i18n.text().reconnecting }}
        @for (player of players(); track player.id) {
          <mv-player [mini]="players().length > 1" [playerId]="player.id" />
          <mv-elapsed countdown [ms]="player.leavesInMs ?? 0" />
        }
      </p>
    }
  `,
  styles: `
    p {
      --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 10);

      position: fixed;
      top: calc(var(--shy-responsive-unit) * 18);
      left: 50%;
      z-index: 1;
      margin-top: 0;
      margin-bottom: 0;
      padding-top: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 6);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 12);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 12);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 12);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 12);
      background-color: var(--shy-neutral-800);
      font-size: calc(var(--shy-responsive-unit) * 10);
      white-space: nowrap;
      transform: translateX(-50%);
    }

    mv-player {
      margin-right: calc(var(--shy-responsive-unit) * 2);
      margin-left: calc(var(--shy-responsive-unit) * 5);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfflinePlayers {
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly players = computed(
    () => this.socket.room()?.players.filter((player) => !player.connected) ?? [],
  );
}
