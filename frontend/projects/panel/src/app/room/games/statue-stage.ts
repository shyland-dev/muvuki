import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, StatueTrack } from '@muvuki/client';
import type { StatueView } from '@muvuki/shared';

@Component({
  selector: 'app-statue-stage',
  imports: [Countdown, PlayerChip, StatueTrack],
  templateUrl: './statue-stage.html',
  styleUrl: './statue-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatueStage {
  readonly game = input.required<StatueView>();
  protected readonly i18n = inject(I18n);
  /** O pódio. */
  protected readonly arrived = computed(() =>
    this.game()
      .runners.filter(({ place }) => place !== null)
      .sort((a, b) => a.place! - b.place!)
      .slice(0, 3),
  );
}
