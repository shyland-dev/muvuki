import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlayerChip, RoomSocket } from '@muvuki/client';

/** As duas últimas mensagens do chat, por alguns segundos, no rodapé ou, nas partidas, ao lado do relógio. */
@Component({
  selector: 'app-chat-feed',
  imports: [PlayerChip],
  template: `
    @for (message of socket.recentChat(); track message.id) {
      <p><mv-player mini [playerId]="message.playerId" /> {{ message.name }}: {{ message.text }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      position: fixed;
      right: calc(var(--shy-responsive-unit) * 16);
      bottom: calc(var(--shy-responsive-unit) * 5);
      z-index: 1;
      justify-items: end;
      row-gap: calc(var(--shy-responsive-unit) * 3);
      max-width: calc(var(--shy-responsive-unit) * 370);
      pointer-events: none;
    }

    /* O rodapé tem o placar, o meio é do jogo, e a borda de cima diz de quem é a vez. */
    :host(.playing) {
      top: calc(var(--shy-responsive-unit) * 9);
      right: calc(var(--shy-responsive-unit) * 60);
      bottom: auto;
      row-gap: calc(var(--shy-responsive-unit) * 1.5);
      max-width: calc(var(--shy-responsive-unit) * 300);
    }

    p {
      box-sizing: border-box;
      max-width: 100%;
      margin-top: 0;
      margin-bottom: 0;
      padding-top: calc(var(--shy-responsive-unit) * 1);
      padding-right: calc(var(--shy-responsive-unit) * 7);
      padding-bottom: calc(var(--shy-responsive-unit) * 1);
      padding-left: calc(var(--shy-responsive-unit) * 2);
      overflow-x: hidden;
      overflow-y: hidden;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 9);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 9);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 9);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 9);
      background-color: var(--shy-color-surface);
      font-size: calc(var(--shy-responsive-unit) * 9);
      text-overflow: ellipsis;
      white-space: nowrap;
      animation-name: enter;
      animation-duration: 250ms;
    }

    :host(.playing) p {
      font-size: calc(var(--shy-responsive-unit) * 8);
    }

    @keyframes enter {
      from {
        opacity: 0;
        transform: translateX(calc(var(--shy-responsive-unit) * -12));
      }
    }
  `,
  host: { role: 'log' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatFeed {
  protected readonly socket = inject(RoomSocket);
}
