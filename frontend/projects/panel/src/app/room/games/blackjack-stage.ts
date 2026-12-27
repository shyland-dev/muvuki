import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SuitCardFace } from '@muvuki/client';
import { type BlackjackView } from '@muvuki/shared';

@Component({
  selector: 'app-blackjack-stage',
  imports: [Countdown, PlayerChip, SuitCardFace],
  templateUrl: './blackjack-stage.html',
  styleUrl: './blackjack-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlackjackStage {
  readonly game = input.required<BlackjackView>();
  protected readonly i18n = inject(I18n);
}
