import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlayerChip, RoomSocket } from '@muvuki/client';

/** As duas últimas mensagens do chat, por alguns segundos, no alto da tela, ao lado do relógio: o meio e o rodapé têm jogo e placar. */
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
      top: calc(var(--shy-responsive-unit) * 18);
      right: calc(var(--shy-responsive-unit) * 60);
      z-index: 1;
      justify-items: end;
      row-gap: calc(var(--shy-responsive-unit) * 1.5);
      max-width: calc(var(--shy-responsive-unit) * 230);
      pointer-events: none;
    }

    /* O aviso de quem caiu fica no centro, na mesma altura. */
    :host(.offline) {
      max-width: calc(var(--shy-responsive-unit) * 150);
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
      font-size: calc(var(--shy-responsive-unit) * 8);
      text-overflow: ellipsis;
      white-space: nowrap;
      animation-name: enter;
      animation-duration: 250ms;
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
