import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { DonkeyView } from '@muvuki/shared';
import { SuitCardFace } from './cards';
import { HandIcon } from './hand-icon';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** A mesa do Burro: quem já passou a carta, quem já bateu e as letras de cada um. */
@Component({
  selector: 'mv-donkey-table',
  imports: [HandIcon, PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    <div class="felt">
      @if (game().winnerHand; as hand) {
        @for (card of hand; track $index) {
          <mv-suit-card [card]="card" />
        }
      } @else if (game().phase === 'slamming') {
        <mv-hand class="slam" [hand]="1" /> <strong>{{ t.donkeyNow }}</strong>
      } @else if (game().phase === 'passing') {
        <span>{{ t.donkeyPassing }}</span>
      } @else {
        <span>{{ t.donkeyNobody }}</span>
      }
    </div>
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.won]="game().slams[0] === seat.playerId"
          [class.turn]="game().loserId === seat.playerId"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">
            @if (game().slams.includes(seat.playerId)) {
              {{ t.place(game().slams.indexOf(seat.playerId) + 1) }}
            } @else if (game().ready.includes(seat.playerId)) {
              ✓
            }
          </span>
          <span class="note"
            ><strong>{{ t.donkeyWord.slice(0, seat.letters).split('').join(' ') }}</strong></span
          >
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .slam {
      --muvuki-hand-size: calc(var(--muvuki-card-width) * 1.2);

      animation-name: muvuki-pop;
      animation-duration: 350ms;
    }
    .felt strong {
      color: var(--muvuki-ink-3);
      font-size: calc(var(--shy-responsive-unit) * 22);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonkeyTable {
  readonly game = input.required<DonkeyView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
}
