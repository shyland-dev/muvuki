import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RoomSocket } from './room-socket';

/** Avatar e nome sobre a cor do jogador. */
@Component({
  selector: 'mv-player',
  template: `
    @if (player(); as player) {
      <span
        class="chip"
        [class.offline]="!player.connected"
        [style.background-color]="'var(--muvuki-player-' + player.color + ')'"
      >
        <span aria-hidden="true">{{ player.avatar }}</span>
        {{ player.name }}
      </span>
    } @else {
      <span class="chip gone">Saiu</span>
    }
  `,
  styles: `
    .chip {
      display: inline-block;
      max-width: 100%;
      box-sizing: border-box;
      padding-top: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 5);
      padding-bottom: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 4);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 10);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 10);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 10);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 10);
      overflow-x: hidden;
      overflow-y: hidden;
      color: var(--muvuki-on-player);
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: middle;
    }

    .offline {
      opacity: 0.5;
    }

    .gone {
      background-color: var(--shy-color-track);
      color: var(--shy-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerChip {
  readonly playerId = input.required<string>();
  private readonly socket = inject(RoomSocket);
  protected readonly player = computed(() =>
    this.socket.room()?.players.find((player) => player.id === this.playerId()),
  );
}
