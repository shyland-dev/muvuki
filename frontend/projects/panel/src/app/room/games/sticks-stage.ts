import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SticksTable } from '@muvuki/client';
import { type SticksView } from '@muvuki/shared';

@Component({
  selector: 'app-sticks-stage',
  imports: [Countdown, PlayerChip, SticksTable],
  templateUrl: './sticks-stage.html',
  styleUrl: './sticks-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SticksStage {
  readonly game = input.required<SticksView>();
  protected readonly i18n = inject(I18n);
}
