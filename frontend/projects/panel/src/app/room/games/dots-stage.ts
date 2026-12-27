import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, DotsBoard, I18n, PlayerChip } from '@muvuki/client';
import type { DotsView } from '@muvuki/shared';

@Component({
  selector: 'app-dots-stage',
  imports: [Countdown, DotsBoard, PlayerChip],
  templateUrl: './dots-stage.html',
  styleUrl: './dots-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DotsStage {
  readonly game = input.required<DotsView>();
  protected readonly i18n = inject(I18n);
  protected readonly totals = computed(() =>
    [...this.game().totals].sort((a, b) => b.count - a.count),
  );
}
