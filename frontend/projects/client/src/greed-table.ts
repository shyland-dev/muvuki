import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { GreedSeat, GreedView } from '@muvuki/shared';
import { Die } from './die';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** Os dados de uma rolagem. A chave muda a cada uma, e a animação começa de novo. */
export const greedDice = ({ dice, kept, step }: GreedSeat) =>
  dice.map((value, index) => ({
    value,
    tone: kept[index] ? ('lit' as const) : ('dim' as const),
    key: `${step}-${index}`,
  }));

/** Os dados e o monte de todos na Ganância. O lado de cada dado vem de `--muvuki-die-size`. */
@Component({
  selector: 'mv-greed-table',
  imports: [Die, PlayerChip],
  template: `
    @let t = i18n.text();
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.won]="isOver() && seat.total === best()"
          [class.out]="seat.state === 'bust' && !isOver()"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">{{ seat.total }}</span>
          <span class="roll">
            @for (die of greedDice(seat); track die.key) {
              <mv-die class="new" [value]="die.value" [tone]="die.tone" />
            }
          </span>
          <span class="note">
            @if (seat.state === 'bust') {
              {{ t.greedBust }}
            } @else if (seat.state === 'stopped') {
              {{ t.greedStopped(seat.pot) }}
            } @else {
              <strong>{{ t.greedPot(seat.pot) }}</strong>
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .seats {
      --muvuki-seat-line: 3;
    }

    .roll {
      display: grid;
      grid-auto-flow: column;
      grid-column-start: 1;
      grid-column-end: 3;
      column-gap: calc(var(--shy-responsive-unit) * 2);
      justify-content: start;
      min-height: var(--muvuki-die-size);
    }

    .new {
      animation-name: muvuki-pop;
      animation-duration: 300ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GreedTable {
  readonly game = input.required<GreedView>();
  protected readonly greedDice = greedDice;
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly best = computed(() =>
    Math.max(...this.game().seats.map(({ total }) => total)),
  );
  protected readonly isOver = computed(
    () => this.game().phase === 'reveal' && this.game().round === this.game().rounds,
  );
}
