import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, StickHand, SticksTable } from '@muvuki/client';
import { STICKS_IN_HAND, type SticksView } from '@muvuki/shared';

@Component({
  selector: 'app-sticks-pad',
  imports: [Countdown, PlayerChip, StickHand, SticksTable],
  templateUrl: './sticks-pad.html',
  styleUrl: './sticks-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SticksPad {
  readonly game = input.required<SticksView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly hands = Array.from({ length: STICKS_IN_HAND + 1 }, (_, count) => count);
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly isYourTurn = computed(() => this.game().turn === this.you());
  /** Todos os totais possíveis. Os que alguém já disse ficam apagados. */
  protected readonly guesses = computed(() => {
    const { seats } = this.game();
    const taken = new Set(seats.map(({ guess }) => guess));
    return Array.from({ length: seats.length * STICKS_IN_HAND + 1 }, (_, guess) => ({
      guess,
      isTaken: taken.has(guess),
    }));
  });

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
