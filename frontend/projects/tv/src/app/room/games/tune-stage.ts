import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, TuneScale } from '@muvuki/client';
import type { TuneView } from '@muvuki/shared';

@Component({
  selector: 'app-tune-stage',
  imports: [Countdown, PlayerChip, TuneScale],
  templateUrl: './tune-stage.html',
  styles: `
    :host {
      --muvuki-scale-size: calc(var(--shy-responsive-unit) * 24);
      --muvuki-scale-font: calc(var(--shy-responsive-unit) * 18);

      display: contents;
    }

    .points {
      margin-left: calc(var(--shy-responsive-unit) * 4);
      color: var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TuneStage {
  readonly game = input.required<TuneView>();
  protected readonly i18n = inject(I18n);
}
