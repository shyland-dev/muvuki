import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BINGO_COLORS, BingoBalls, BingoCard, Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type BingoView } from '@muvuki/shared';

@Component({
  selector: 'app-bingo-stage',
  imports: [BingoBalls, BingoCard, Countdown, PlayerChip],
  templateUrl: './bingo-stage.html',
  styleUrl: './bingo-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BingoStage {
  readonly game = input.required<BingoView>();
  protected readonly i18n = inject(I18n);
  /** Uma linha por letra, com os quinze números dela. */
  protected readonly rows = [0, 1, 2, 3, 4].map((row) => ({
    letter: 'BINGO'[row],
    color: BINGO_COLORS[row],
    numbers: Array.from({ length: 15 }, (_, index) => row * 15 + index + 1),
  }));
}
