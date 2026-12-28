import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { TapsView } from '@muvuki/shared';

@Component({
  selector: 'app-taps-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './taps-stage.html',
  styleUrl: './taps-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TapsStage {
  readonly game = input.required<TapsView>();
  protected readonly i18n = inject(I18n);

  /** Quanto a barra desliza: a de quem está na frente enche a pista. */
  protected shift(count: number): string {
    const best = Math.max(20, ...this.game().racers.map((racer) => racer.count));
    return `translateX(${(count / best) * 100 - 100}%)`;
  }
}
