import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, DominoTable, I18n, PlayerChip } from '@muvuki/client';
import type { DominoView } from '@muvuki/shared';

@Component({
  selector: 'app-domino-stage',
  imports: [Countdown, DominoTable, PlayerChip],
  templateUrl: './domino-stage.html',
  styleUrl: './domino-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DominoStage {
  readonly game = input.required<DominoView>();
  protected readonly i18n = inject(I18n);
}
