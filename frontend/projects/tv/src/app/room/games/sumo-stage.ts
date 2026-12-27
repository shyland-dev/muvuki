import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SumoRing } from '@muvuki/client';
import type { SumoView } from '@muvuki/shared';

@Component({
  selector: 'app-sumo-stage',
  imports: [Countdown, PlayerChip, SumoRing],
  templateUrl: './sumo-stage.html',
  styleUrl: './sumo-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SumoStage {
  readonly game = input.required<SumoView>();
  protected readonly i18n = inject(I18n);
}
