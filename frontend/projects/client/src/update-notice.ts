import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Avisa que há versão nova. A partida termina normalmente, e a sala volta sozinha depois da troca. */
@Component({
  selector: 'mv-update-notice',
  template: `
    @if (socket.room(); as room) {
      @if (room.updating) {
        <p role="status">{{ room.game ? i18n.text().updateLater : i18n.text().updateNow }}</p>
      }
    }
  `,
  styles: `
    p {
      margin-top: 0;
      margin-bottom: 0;
      padding-top: var(--muvuki-notice-padding, calc(var(--shy-responsive-unit) * 1.5));
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: var(--muvuki-notice-padding, calc(var(--shy-responsive-unit) * 1.5));
      padding-left: calc(var(--shy-responsive-unit) * 6);
      background-color: var(--shy-color-primary);
      color: var(--shy-color-on-primary);
      line-height: 1.2;
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpdateNotice {
  protected readonly socket = inject(RoomSocket);
  protected readonly i18n = inject(I18n);
}
