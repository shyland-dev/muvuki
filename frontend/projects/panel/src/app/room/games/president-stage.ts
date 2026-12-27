import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, PresidentTable } from '@muvuki/client';
import { type PresidentView } from '@muvuki/shared';

@Component({
  selector: 'app-president-stage',
  imports: [Countdown, PlayerChip, PresidentTable],
  templateUrl: './president-stage.html',
  styleUrl: './president-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresidentStage {
  readonly game = input.required<PresidentView>();
  protected readonly i18n = inject(I18n);
  protected readonly winner = computed(
    () => this.game().seats.find(({ place }) => place === 0)?.playerId ?? '',
  );
}
