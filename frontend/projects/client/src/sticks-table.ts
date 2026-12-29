import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { SticksView } from '@muvuki/shared';
import { PlayerChip } from './player-chip';
import { StickHand } from './stick-hand';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** Roda da Porrinha: as mãos, fechadas até o fim, e os palpites. */
@Component({
  selector: 'mv-sticks-table',
  imports: [PlayerChip, StickHand],
  template: `
    @let t = i18n.text();
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.turn]="seat.playerId === game().turn"
          [class.won]="seat.points"
          [class.out]="game().phase === 'hiding' && !seat.ready"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <mv-stick-hand class="fist" [count]="seat.sticks" />
          <span class="note guess">
            @if (seat.guess !== null) {
              {{ t.sticksSaid }} <strong>{{ seat.guess }}</strong>
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .fist {
      grid-row-start: 1;
      grid-row-end: 3;
      grid-column-start: 2;
    }

    .tall .fist {
      grid-row-start: 2;
    }

    .guess {
      grid-column-end: 2;
      min-height: calc(var(--shy-responsive-unit) * 14);
    }

    .guess strong {
      font-size: calc(var(--shy-responsive-unit) * 13);
      line-height: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SticksTable {
  readonly game = input.required<SticksView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
}
