import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PokerTable, PlayerChip } from '@muvuki/client';
import { type PokerView } from '@muvuki/shared';

@Component({
  selector: 'app-poker-stage',
  imports: [Countdown, PokerTable, PlayerChip],
  templateUrl: './poker-stage.html',
  styleUrl: './poker-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokerStage {
  readonly game = input.required<PokerView>();
  protected readonly i18n = inject(I18n);
}
