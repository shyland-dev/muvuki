import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, PuzzleBoard, PuzzleMini } from '@muvuki/client';
import type { PuzzleView } from '@muvuki/shared';

@Component({
  selector: 'app-puzzle-stage',
  imports: [Countdown, PlayerChip, PuzzleBoard, PuzzleMini],
  templateUrl: './puzzle-stage.html',
  styleUrl: './puzzle-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuzzleStage {
  readonly game = input.required<PuzzleView>();
  protected readonly i18n = inject(I18n);
}
