import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, TrumpsTable } from '@muvuki/client';
import type { TrumpsView } from '@muvuki/shared';

@Component({
  selector: 'app-trumps-stage',
  imports: [Countdown, PlayerChip, TrumpsTable],
  templateUrl: './trumps-stage.html',
  styleUrl: './trumps-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrumpsStage {
  readonly game = input.required<TrumpsView>();
  protected readonly i18n = inject(I18n);
}
