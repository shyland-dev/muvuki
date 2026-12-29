import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PokerView } from '@muvuki/shared';
import { SuitCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';

/** Mesa de Pôquer: cartas comuns, pote e cada pessoa com as fichas. As cartas comuns usam `--muvuki-card-width`. */
@Component({
  selector: 'mv-poker-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    <div class="felt">
      <span class="cards">
        @for (card of cards(); track $index) {
          @if (card) {
            <mv-suit-card [card]="card" />
          } @else {
            <span class="slot"></span>
          }
        }
      </span>
      <span class="pot">
        {{ t.pokerPot }} <strong>{{ game().pot }}</strong>
      </span>
    </div>
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.turn]="seat.playerId === game().turn"
          [class.won]="seat.won"
          [class.out]="seat.isOut"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="hand">
            @if (!seat.isOut) {
              @for (index of [0, 1]; track index) {
                <mv-suit-card [card]="seat.cards ? seat.cards[index]! : null" />
              }
            }
          </span>
          <span class="chips">
            <i></i>{{ seat.chips }}
            @if (seat.playerId === game().dealer) {
              <b>D</b>
            }
          </span>
          <span class="move">
            @if (seat.won) {
              <strong>+{{ seat.won }}</strong>
            }
            @if (seat.rank !== null) {
              {{ t.pokerRanks[seat.rank] }}
            } @else if (!seat.won && seat.move) {
              {{ t.pokerMoves[seat.move] }}
              {{ seat.move === 'fold' || seat.move === 'check' ? '' : seat.bet || '' }}
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 8);
      justify-items: center;
      width: 100%;
    }

    .felt {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      justify-items: center;
      box-sizing: border-box;
      max-width: 100%;
      padding-top: calc(var(--shy-responsive-unit) * 7);
      padding-right: calc(var(--shy-responsive-unit) * 10);
      padding-bottom: calc(var(--shy-responsive-unit) * 7);
      padding-left: calc(var(--shy-responsive-unit) * 10);
      border-top-left-radius: var(--muvuki-felt-radius);
      border-top-right-radius: var(--muvuki-felt-radius);
      border-bottom-right-radius: var(--muvuki-felt-radius);
      border-bottom-left-radius: var(--muvuki-felt-radius);
      background-color: var(--muvuki-felt);
      color: #ffffff;
    }

    .cards {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--muvuki-card-width) * 0.12);
    }

    .slot {
      box-sizing: border-box;
      width: var(--muvuki-card-width);
      height: calc(var(--muvuki-card-width) * 1.4);
      border-top-left-radius: calc(var(--muvuki-card-width) * 0.12);
      border-top-right-radius: calc(var(--muvuki-card-width) * 0.12);
      border-bottom-right-radius: calc(var(--muvuki-card-width) * 0.12);
      border-bottom-left-radius: calc(var(--muvuki-card-width) * 0.12);
      background-color: rgba(0, 0, 0, 0.25);
    }

    .pot {
      font-size: calc(var(--shy-responsive-unit) * 11);
      line-height: 1;
    }

    .pot strong {
      color: var(--muvuki-ink-3);
      font-size: calc(var(--shy-responsive-unit) * 15);
    }

    .seats {
      --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 9);
      --muvuki-card-width: calc(var(--shy-responsive-unit) * 15);

      display: grid;
      grid-template-columns: repeat(var(--muvuki-poker-columns, 2), minmax(0, 1fr));
      row-gap: calc(var(--shy-responsive-unit) * 5);
      column-gap: calc(var(--shy-responsive-unit) * 5);
      width: 100%;
      margin-top: 0;
      margin-right: 0;
      margin-bottom: 0;
      margin-left: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      font-size: calc(var(--shy-responsive-unit) * 8);
      list-style-type: none;
    }

    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      column-gap: calc(var(--shy-responsive-unit) * 3);
      align-items: center;
      min-width: 0;
      padding-top: calc(var(--shy-responsive-unit) * 3);
      padding-right: calc(var(--shy-responsive-unit) * 4);
      padding-bottom: calc(var(--shy-responsive-unit) * 3);
      padding-left: calc(var(--shy-responsive-unit) * 4);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      background-color: var(--shy-color-surface);
      text-align: left;
    }

    li mv-player {
      max-width: 100%;
      min-width: 0;
    }

    .turn {
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 2) currentColor;
    }

    .won {
      background-color: var(--muvuki-felt-soft);
    }

    .out {
      opacity: 0.65;
    }

    .hand {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 1);
      grid-row-start: 1;
      grid-row-end: 3;
      grid-column-start: 2;
      align-self: center;
      min-width: calc(var(--shy-responsive-unit) * 31);
      min-height: calc(var(--shy-responsive-unit) * 21);
    }

    .tall mv-player {
      grid-column-start: 1;
      grid-column-end: 3;
    }

    .tall .hand {
      grid-row-start: 2;
      grid-row-end: 4;
    }

    .tall .move {
      grid-column-end: 2;
    }

    .chips,
    .move {
      color: var(--shy-color-text);
    }

    .chips {
      line-height: 1.1;
    }

    .chips i {
      display: inline-block;
      box-sizing: border-box;
      width: calc(var(--shy-responsive-unit) * 6);
      height: calc(var(--shy-responsive-unit) * 6);
      margin-right: calc(var(--shy-responsive-unit) * 2);
      border-top-width: calc(var(--shy-responsive-unit) * 1.5);
      border-right-width: calc(var(--shy-responsive-unit) * 1.5);
      border-bottom-width: calc(var(--shy-responsive-unit) * 1.5);
      border-left-width: calc(var(--shy-responsive-unit) * 1.5);
      border-top-style: dotted;
      border-right-style: dotted;
      border-bottom-style: dotted;
      border-left-style: dotted;
      border-top-color: #7a4d00;
      border-right-color: #7a4d00;
      border-bottom-color: #7a4d00;
      border-left-color: #7a4d00;
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
      background-color: var(--muvuki-ink-3);
    }

    .chips b {
      margin-left: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 2);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 3);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 3);
      background-color: #ffffff;
      color: var(--muvuki-outline);
      font-size: calc(var(--shy-responsive-unit) * 8);
    }

    .move {
      grid-column-start: 1;
      grid-column-end: 3;
      min-height: calc(var(--muvuki-note-size, calc(var(--shy-responsive-unit) * 8)) * 1.15);
      overflow-x: hidden;
      overflow-y: hidden;
      font-size: var(--muvuki-note-size, inherit);
      line-height: 1.15;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .move strong {
      color: var(--muvuki-ink-text-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokerTable {
  readonly game = input.required<PokerView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly cards = computed(() =>
    Array.from({ length: 5 }, (_, index) => this.game().community[index] ?? null),
  );
}
