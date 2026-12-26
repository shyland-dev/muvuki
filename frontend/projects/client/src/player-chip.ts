import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Avatar e nome sobre a cor do jogador. */
@Component({
  selector: 'mv-player',
  template: `
    @if (player(); as player) {
      <span
        class="chip"
        [class.mini]="mini()"
        [class.robot]="player.avatar === 'bot'"
        [class.offline]="!player.connected"
        [class.team]="player.team !== null"
        [style.background-color]="'var(--muvuki-player-' + player.color + ')'"
        [style.--muvuki-chip-team]="'var(--muvuki-team-' + player.team + ')'"
      >
        <img
          class="avatar"
          [alt]="mini() ? player.name : ''"
          [src]="'avatars/' + player.avatar + '.svg'"
        />
        @if (!mini()) {
          <span class="name">{{ player.name }}</span>
        }
      </span>
    } @else {
      <span class="chip gone">{{ i18n.text().gone }}</span>
    }
  `,
  styles: `
    .chip {
      display: inline-grid;
      grid-auto-flow: column;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 2);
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
      color: var(--muvuki-on-player);
      font-weight: 600;
      vertical-align: middle;
    }

    /* Quem aumenta a fonte do nome ajusta também --muvuki-avatar-size. */
    .name {
      min-width: 0;
      overflow-x: hidden;
      overflow-y: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .avatar {
      width: var(--muvuki-avatar-size, calc(var(--shy-responsive-unit) * 10));
      height: var(--muvuki-avatar-size, calc(var(--shy-responsive-unit) * 10));
    }

    .mini {
      padding-top: calc(var(--shy-responsive-unit) * 1);
      padding-right: calc(var(--shy-responsive-unit) * 1);
      padding-bottom: calc(var(--shy-responsive-unit) * 1);
      padding-left: calc(var(--shy-responsive-unit) * 1);
    }

    /* A sombra acompanha o canto redondo; o contorno, no Chromium 68, não. */
    .team {
      box-shadow:
        0 0 0 calc(var(--shy-responsive-unit) * 0.7) var(--shy-color-bg),
        0 0 0 calc(var(--shy-responsive-unit) * 2) var(--muvuki-chip-team);
    }

    /* Cantos retos: dá para saber quem é robô mesmo sem o nome. */
    .robot {
      border-top-left-radius: calc(var(--shy-responsive-unit) * 2);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 2);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 2);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 2);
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
  /** Só o avatar, onde o nome não cabe. */
  readonly mini = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly player = computed(() => {
    const id = this.playerId();
    // Adversários do jogo solo.
    if (id.startsWith('bot'))
      return {
        name: this.i18n.text().bot(id.slice(3)),
        avatar: 'bot',
        color: 0,
        connected: true,
        team: null,
      };
    const room = this.socket.room();
    const guest = room?.audience.find((person) => person.id === id);
    return guest
      ? { ...guest, color: 0, team: null }
      : room?.players.find((player) => player.id === id);
  });
}
