import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, LiarTable, PlayerChip } from '@muvuki/client';
import { type LiarView } from '@muvuki/shared';

@Component({
  selector: 'app-liar-stage',
  imports: [Countdown, PlayerChip, LiarTable],
  templateUrl: './liar-stage.html',
  styleUrl: './liar-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiarStage {
  readonly game = input.required<LiarView>();
  protected readonly i18n = inject(I18n);
}
