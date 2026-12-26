import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Countdown } from './countdown';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Faixa no topo com a contagem para começar sem esperar os últimos. */
@Component({
  selector: 'mv-starting-bar',
  imports: [Countdown],
  template: `
    @if (socket.room()?.startsInMs; as remaining) {
      <p role="status">{{ i18n.text().startsIn }} <mv-countdown [remainingMs]="remaining" /></p>
    }
  `,
  styles: `
    p {
      --muvuki-countdown-color: var(--muvuki-on-accent);

      position: fixed;
      top: 0;
      right: 0;
      left: 0;
      z-index: 2;
      margin-top: 0;
      margin-bottom: 0;
      padding-top: calc(var(--shy-responsive-unit) * 3);
      padding-bottom: calc(var(--shy-responsive-unit) * 3);
      background-color: var(--muvuki-accent-400);
      color: var(--muvuki-on-accent);
      font-weight: 600;
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StartingBar {
  protected readonly socket = inject(RoomSocket);
  protected readonly i18n = inject(I18n);
}
