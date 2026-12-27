import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, TycoonCity } from '@muvuki/client';
import type { TycoonView } from '@muvuki/shared';

@Component({
  selector: 'app-tycoon-stage',
  imports: [Countdown, TycoonCity],
  templateUrl: './tycoon-stage.html',
  styleUrl: './tycoon-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TycoonStage {
  readonly game = input.required<TycoonView>();
  protected readonly i18n = inject(I18n);
}
