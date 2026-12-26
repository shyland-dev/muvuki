import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Drawing, I18n, PlayerChip } from '@muvuki/client';
import type { DrawView } from '@muvuki/shared';

@Component({
  selector: 'app-draw-stage',
  imports: [Countdown, Drawing, PlayerChip],
  templateUrl: './draw-stage.html',
  styleUrl: './draw-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawStage {
  readonly game = input.required<DrawView>();
  protected readonly i18n = inject(I18n);
}
