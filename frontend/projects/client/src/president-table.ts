import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { PresidentView } from '@muvuki/shared';
import { PlayerChip } from './player-chip';
import { SuitCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** Mesa do Presidente: as cartas a vencer e quantas cada pessoa ainda tem. */
@Component({
  selector: 'mv-president-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    <div class="felt" [class.many]="(game().top?.cards?.length ?? 0) > 4">
      @if (game().top; as top) {
        @for (card of top.cards; track $index) {
          <mv-suit-card [card]="card" />
        }
      } @else {
        <span>{{ t.presidentClear }}</span>
      }
    </div>
    <!-- A mão de quem joga sem painel: antes das pessoas, para não sair da tela. -->
    <ng-content />
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.turn]="seat.playerId === game().turn"
          [class.won]="seat.place === 0"
          [class.out]="seat.passed && seat.place === null"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">
            @if (seat.place === null) {
              <mv-suit-card class="back" [card]="null" /> {{ seat.cards }}
            } @else {
              <strong>{{ t.place(seat.place + 1) }}</strong>
            }
          </span>
          <span class="note">
            @if (seat.place !== null) {
              <strong>{{ title(seat.place) }}</strong>
            } @else if (seat.passed) {
              {{ t.pokerMoves.check }}
            } @else if (game().top?.playerId === seat.playerId) {
              {{ t.presidentOwner }}
            } @else if (seat.last !== null) {
              {{ title(seat.last) }}
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .felt {
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }

    .many {
      --muvuki-card-width: var(--muvuki-small-card);

      column-gap: calc(var(--shy-responsive-unit) * 2);
    }

    .back {
      --muvuki-card-width: calc(var(--shy-responsive-unit) * 8);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresidentTable {
  readonly game = input.required<PresidentView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);

  protected title(place: number): string {
    const { presidentTitles } = this.i18n.text();
    if (place === this.game().seats.length - 1) return presidentTitles[2]!;
    return place < 2 ? presidentTitles[place]! : '';
  }
}
