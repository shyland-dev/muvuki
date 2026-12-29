import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { TrumpsView } from '@muvuki/shared';
import { AnimalCard, animalName, animalValue } from './animal-card';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** A mesa do Trunfo Animal: a carta que levou e, em volta, a de cada pessoa. */
@Component({
  selector: 'mv-trumps-table',
  imports: [AnimalCard, PlayerChip],
  template: `
    @let t = i18n.text();
    @if (winner(); as seat) {
      <mv-animal-card class="best" [animal]="seat.animal!" [stat]="game().stat" />
    }
    <ol class="seats" [class.tall]="socket.hasLongName(seats())">
      @for (seat of seats(); track seat.playerId) {
        <li
          [class.turn]="game().phase === 'calling' && seat.playerId === game().callerId"
          [class.won]="seat.isBest"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">{{ t.trumpsWon(seat.won) }}</span>
          <span class="note">{{ seat.note }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    .tall .side {
      grid-column-start: 1;
    }

    /* A carta e o número não cabem ao lado das mesas. */
    .tall .note {
      grid-row-start: 3;
      grid-column-end: 3;
    }

    /* Animais de nome comprido usam duas linhas, menos no painel. */
    .note {
      white-space: var(--muvuki-name-wrap, normal);
    }

    .best {
      width: var(--muvuki-best-width, calc(var(--shy-responsive-unit) * 90));
      animation-name: muvuki-pop;
      animation-duration: 300ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrumpsTable {
  readonly game = input.required<TrumpsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly winner = computed(() => {
    const { phase, seats } = this.game();
    return phase === 'showing' ? seats.find(({ isBest }) => isBest) : undefined;
  });
  protected readonly seats = computed(() => {
    const { phase, seats, stat } = this.game();
    const language = this.i18n.language();
    const t = this.i18n.text();
    return seats.map((seat) => {
      let note = phase === 'choosing' && seat.isReady ? t.trumpsReady : '';
      if (phase === 'showing' && seat.animal !== null && stat !== null)
        note = `${animalName(seat.animal, language)} · ${animalValue(seat.animal, stat, language, t.trumpsUnits)}`;
      return { ...seat, note };
    });
  });
}
