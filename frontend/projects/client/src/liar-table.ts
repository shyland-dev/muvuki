import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { LiarView } from '@muvuki/shared';
import { Die } from './die';
import { PlayerChip } from './player-chip';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** Mesa do Mentiroso: a aposta atual e os dados de cada um, fechados até alguém duvidar. */
@Component({
  selector: 'mv-liar-table',
  imports: [Die, PlayerChip],
  template: `
    @let t = i18n.text();
    <div class="felt">
      @if (game().bid; as bid) {
        <strong class="count">{{ bid.count }} ×</strong>
        <mv-die class="bid" [value]="bid.face" />
        @if (game().result; as result) {
          <span>{{ t.liarThere(result.count) }}</span>
        } @else {
          <span>{{ t.liarOf(game().total) }}</span>
        }
      } @else {
        <span>{{ t.liarOpen(game().total) }}</span>
      }
    </div>
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.turn]="seat.playerId === game().turn"
          [class.won]="seat.playerId === game().result?.winnerId"
          [class.out]="seat.playerId === game().result?.loserId"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">
            @if (seat.bid; as bid) {
              {{ bid.count }} × <mv-die class="small" [value]="bid.face" />
            }
          </span>
          <span class="dice">
            @for (die of diceOf(seat); track $index) {
              <mv-die [value]="die" [tone]="toneOf(die)" />
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .count {
      font-size: calc(var(--shy-responsive-unit) * 24);
      line-height: 1;
    }

    .bid {
      --muvuki-die-size: calc(var(--shy-responsive-unit) * 27);
    }

    .small {
      --muvuki-die-size: calc(var(--shy-responsive-unit) * 10);
    }

    .tall .side {
      grid-column-start: 1;
      min-height: calc(var(--shy-responsive-unit) * 11);
    }

    .dice {
      display: grid;
      grid-auto-flow: column;
      grid-column-start: 1;
      grid-column-end: 3;
      column-gap: calc(var(--shy-responsive-unit) * 2);
      justify-content: start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiarTable {
  readonly game = input.required<LiarView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);

  protected diceOf({ dice, count }: LiarView['seats'][number]): readonly number[] {
    return dice ?? Array<number>(count).fill(0);
  }

  /** Na dúvida, acende os dados que contam para a aposta. O 1 conta sempre. */
  protected toneOf(die: number): 'plain' | 'lit' | 'dim' {
    if (!die) return 'plain';
    return die === 1 || die === this.game().bid?.face ? 'lit' : 'dim';
  }
}
