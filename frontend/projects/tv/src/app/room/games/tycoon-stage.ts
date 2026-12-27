import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { TYCOON, type TycoonView } from '@muvuki/shared';
import { move, playFrames, sideBySide } from './frames';

@Component({
  selector: 'app-tycoon-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './tycoon-stage.html',
  styleUrl: './tycoon-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TycoonStage {
  readonly game = input.required<TycoonView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly frame = playFrames(this.game, 350);
  protected readonly isCrowded = computed(() => this.game().players.length > 6);
  /** A cidade é a borda de uma grade de 7 por 5, no sentido do relógio. */
  protected readonly places = Array.from({ length: TYCOON.cells }, (_, cell) => {
    if (cell < 7) return { row: 0, column: cell };
    if (cell < 11) return { row: cell - 6, column: 6 };
    if (cell < 17) return { row: 4, column: 16 - cell };
    return { row: 20 - cell, column: 0 };
  });
  protected readonly cells = computed(() =>
    this.game().cells.map((cell) => {
      const owner = this.socket.room()?.players.find(({ id }) => id === cell.owner);
      return {
        ...cell,
        color: cell.owner ? `var(--muvuki-player-${owner?.color ?? 0})` : null,
        rent: Math.round(cell.price * TYCOON.rent * cell.level),
        houses: Array.from({ length: cell.level }, (_, index) => index),
      };
    }),
  );
  protected readonly prizes = {
    start: `+${TYCOON.salary}`,
    gift: `+${TYCOON.gift}`,
    tax: `-${TYCOON.tax}`,
    lot: '',
  };
  protected readonly tokens = computed(() =>
    sideBySide(this.game().frames[this.frame()]!, this.isCrowded() ? 6 : 3).map((token) => {
      const { row, column } = this.places[token.cell]!;
      return { ...token, place: move(column, row) };
    }),
  );
}
