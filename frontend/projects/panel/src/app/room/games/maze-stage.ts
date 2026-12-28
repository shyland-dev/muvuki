import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Arrow, Countdown, I18n, MazeMap, PlayerChip } from '@muvuki/client';
import type { MazeView } from '@muvuki/shared';

@Component({
  selector: 'app-maze-stage',
  imports: [Arrow, Countdown, MazeMap, PlayerChip],
  templateUrl: './maze-stage.html',
  styleUrl: './maze-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazeStage {
  readonly game = input.required<MazeView>();
  protected readonly i18n = inject(I18n);
}
