import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, QueensBoard } from '@muvuki/client';
import { type QueensView } from '@muvuki/shared';

@Component({
  selector: 'app-queens-stage',
  imports: [Countdown, PlayerChip, QueensBoard],
  templateUrl: './queens-stage.html',
  styleUrl: './queens-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QueensStage {
  readonly game = input.required<QueensView>();
  protected readonly i18n = inject(I18n);
}
