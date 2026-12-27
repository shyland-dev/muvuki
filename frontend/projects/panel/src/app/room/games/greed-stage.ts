import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, GreedTable, I18n } from '@muvuki/client';
import type { GreedView } from '@muvuki/shared';

@Component({
  selector: 'app-greed-stage',
  imports: [Countdown, GreedTable],
  templateUrl: './greed-stage.html',
  styleUrl: './greed-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GreedStage {
  readonly game = input.required<GreedView>();
  protected readonly i18n = inject(I18n);
}
