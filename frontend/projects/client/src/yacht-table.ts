import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { YachtView } from '@muvuki/shared';
import { Die } from './die';
import { PlayerChip } from './player-chip';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** Os dados de todos no General. O lado de cada um vem de `--muvuki-die-size`. */
@Component({
  selector: 'mv-yacht-table',
  imports: [Die, PlayerChip],
  template: `
    @let t = i18n.text();
    <ol class="seats" [class.tall]="socket.hasLongName(game().seats)">
      @for (seat of game().seats; track seat.playerId) {
        <li
          [class.won]="game().phase === 'reveal' && seat.total === best() && isOver()"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">{{ seat.total }}</span>
          <span class="dice">
            @for (die of dice(seat); track die.key) {
              <mv-die [value]="die.value" [class.rolled]="die.isNew" />
            }
          </span>
          <span class="note">
            @if (seat.line === null) {
              {{ t.yachtRolls(seat.rolls) }}
            } @else {
              {{ t.yachtLines[seat.line] }} <strong>+{{ seat.gained }}</strong>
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

    .side {
      font-size: calc(var(--shy-responsive-unit) * 11);
    }

    .dice {
      display: grid;
      grid-auto-flow: column;
      grid-column-start: 1;
      grid-column-end: 3;
      column-gap: calc(var(--shy-responsive-unit) * 3);
      justify-content: start;
    }

    .rolled {
      animation-name: muvuki-pop;
      animation-duration: 350ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YachtTable {
  readonly game = input.required<YachtView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly best = computed(() =>
    Math.max(...this.game().seats.map(({ total }) => total)),
  );
  protected readonly isOver = computed(() => this.game().round === this.game().rounds);

  /** O dado que rolou muda de chave, e a animação começa de novo. */
  protected dice({ dice, held, rolls }: YachtView['seats'][number]) {
    return dice.map((value, index) => {
      const isNew = !(held & (1 << index));
      return { value, isNew, key: isNew ? `${this.game().round}-${rolls}-${index}` : index };
    });
  }
}
