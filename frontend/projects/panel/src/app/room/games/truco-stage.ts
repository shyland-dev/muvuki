import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, TrucoTableView } from '@muvuki/client';
import { type TrucoView } from '@muvuki/shared';

@Component({
  selector: 'app-truco-stage',
  imports: [Countdown, PlayerChip, TrucoTableView],
  templateUrl: './truco-stage.html',
  styleUrl: './truco-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrucoStage {
  readonly game = input.required<TrucoView>();
  protected readonly i18n = inject(I18n);
}
