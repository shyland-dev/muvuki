import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, FourBoardView, I18n, PlayerChip } from '@muvuki/client';
import { type FourView } from '@muvuki/shared';

@Component({
  selector: 'app-four-stage',
  imports: [Countdown, FourBoardView, PlayerChip],
  templateUrl: './four-stage.html',
  styleUrl: './four-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FourStage {
  readonly game = input.required<FourView>();
  protected readonly i18n = inject(I18n);
}
