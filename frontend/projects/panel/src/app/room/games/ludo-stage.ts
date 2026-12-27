import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Die, I18n, LudoBoard, PlayerChip } from '@muvuki/client';
import { type LudoView } from '@muvuki/shared';

@Component({
  selector: 'app-ludo-stage',
  imports: [Countdown, Die, LudoBoard, PlayerChip],
  templateUrl: './ludo-stage.html',
  styleUrl: './ludo-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LudoStage {
  readonly game = input.required<LudoView>();
  protected readonly i18n = inject(I18n);
}
