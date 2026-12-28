import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, YachtTable } from '@muvuki/client';
import { type YachtView } from '@muvuki/shared';

@Component({
  selector: 'app-yacht-stage',
  imports: [Countdown, PlayerChip, YachtTable],
  templateUrl: './yacht-stage.html',
  styleUrl: './yacht-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YachtStage {
  readonly game = input.required<YachtView>();
  protected readonly i18n = inject(I18n);
  protected readonly leader = computed(
    () => this.game().seats.reduce((a, b) => (b.total > a.total ? b : a)).playerId,
  );
}
