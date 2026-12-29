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

const LONG_WORD = 9;

/** Avatar e nome sobre a cor do jogador. */
@Component({
  selector: 'mv-player',
  template: `
    @if (player(); as player) {
      <span
        class="chip"
        [class.mini]="mini()"
        [class.robot]="player.avatar === 'bot'"
        [class.offline]="!player.connected || player.sitsOut"
        [class.team]="player.team !== null"
        [style.background-color]="'var(--muvuki-player-' + player.color + ')'"
        [style.--muvuki-chip-team]="'var(--muvuki-team-' + player.team + ')'"
      >
        <img
          class="avatar"
          [alt]="mini() ? player.name : ''"
          [src]="'avatars/' + player.avatar + '.svg'"
        />
        @if (player.host) {
          <svg
            class="crown"
            viewBox="0 0 24 18"
            role="img"
            [attr.aria-label]="i18n.text().hostStatus"
          >
            <path d="M2 16L1 4l6 4 5-7 5 7 6-4-1 12z" />
          </svg>
        }
        @if (!mini()) {
          <span class="name" [class.long]="isLong()">{{ player.name }}</span>
        }
      </span>
    } @else {
      <span class="chip gone">{{ i18n.text().gone }}</span>
    }
  `,
  styles: `
    .chip {
      position: relative;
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

    /* Sem largura para o nome inteiro, ele quebra em duas linhas, menos no painel. Quem aumenta a fonte ajusta também --muvuki-avatar-size. */
    .name {
      min-width: 0;
      overflow-x: hidden;
      overflow-y: hidden;
      line-height: 1.15;
      overflow-wrap: break-word;
      text-overflow: ellipsis;
      white-space: var(--muvuki-name-wrap, normal);
    }

    .long {
      font-size: 82%;
    }

    .avatar {
      width: var(--muvuki-avatar-size, calc(var(--shy-responsive-unit) * 10));
      height: var(--muvuki-avatar-size, calc(var(--shy-responsive-unit) * 10));
    }

    /* Por cima da borda, para não mudar a largura de nenhuma lista. */
    .crown {
      position: absolute;
      top: calc(var(--shy-responsive-unit) * -4);
      left: calc(var(--shy-responsive-unit) * -1);
      width: calc(var(--shy-responsive-unit) * 10);
      height: calc(var(--shy-responsive-unit) * 7.5);
      transform: rotate(-14deg);
      fill: var(--muvuki-ink-3);
      stroke: #7a4a00;
      stroke-width: 1.5;
      stroke-linejoin: round;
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
  /** Uma palavra comprida fica menor, para não quebrar no meio dela. */
  protected readonly isLong = computed(() =>
    (this.player()?.name ?? '').split(' ').some((word) => word.length > LONG_WORD),
  );
  protected readonly player = computed(() => {
    const id = this.playerId();
    // Adversários do jogo solo.
    if (id.startsWith('bot'))
      return {
        name: this.i18n.text().bot(id.slice(3)),
        avatar: 'bot',
        color: 0,
        connected: true,
        sitsOut: false,
        host: false,
        team: null,
      };
    const room = this.socket.room();
    const guest = room?.audience.find((person) => person.id === id);
    if (guest) return { ...guest, sitsOut: false, color: 0, host: false, team: null };
    const player = room?.players.find((item) => item.id === id);
    const former = room?.former.find((item) => item.id === id);
    return (
      player ?? (former && { ...former, connected: false, sitsOut: true, host: false, team: null })
    );
  });
}
