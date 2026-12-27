import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { BluffView } from '@muvuki/shared';

@Component({
  selector: 'app-bluff-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './bluff-stage.html',
  styleUrl: './bluff-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BluffStage {
  readonly game = input.required<BluffView>();
  protected readonly i18n = inject(I18n);
  protected readonly text = computed(() => {
    const t = this.i18n.text();
    return this.game().id === 'bluff'
      ? { write: t.bluffWrite, vote: t.bluffVote, legend: t.bluffLegend, votes: t.fooled }
      : { write: t.quipsWrite, vote: t.quipsVote, legend: t.quipsLegend, votes: t.liked };
  });
}
