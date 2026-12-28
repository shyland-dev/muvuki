import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PlayerChip, RoomSocket } from '@muvuki/client';

/** Aviso curto da última mensagem do chat, sobre a barra do topo. Não recebe toques, para nunca atrapalhar uma jogada. */
@Component({
  selector: 'app-chat-notice',
  imports: [PlayerChip],
  template: `
    @for (message of messages(); track message.id) {
      <p>
        <mv-player mini [playerId]="message.playerId" /> <b>{{ message.name }}</b>
        {{ message.text }}
      </p>
    }
  `,
  styles: `
    :host {
      display: grid;
      position: fixed;
      top: calc(var(--shy-responsive-unit) * 2 + var(--shy-safe-area-top));
      right: calc(var(--shy-responsive-unit) * 8);
      left: calc(var(--shy-responsive-unit) * 8);
      z-index: 2;
      justify-items: center;
      pointer-events: none;
    }

    p {
      box-sizing: border-box;
      max-width: 100%;
      margin-top: 0;
      margin-bottom: 0;
      padding-top: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 7);
      padding-bottom: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 3);
      overflow-x: hidden;
      overflow-y: hidden;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 8);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 8);
      background-color: var(--shy-color-text);
      color: var(--shy-color-surface);
      font-size: calc(var(--shy-responsive-unit) * 7);
      line-height: 1.6;
      text-overflow: ellipsis;
      white-space: nowrap;
      animation-name: drop;
      animation-duration: 250ms;
    }

    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(calc(var(--shy-responsive-unit) * -12));
      }
    }
  `,
  host: { role: 'status' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatNotice {
  private readonly socket = inject(RoomSocket);
  /** Só a última, sem as deste aparelho nem as de quem ele silenciou. */
  protected readonly messages = computed(() =>
    this.socket
      .recentChat()
      .filter(
        ({ playerId }) =>
          playerId !== this.socket.room()?.you && !this.socket.muted().has(playerId),
      )
      .slice(-1),
  );
}
