import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SuitCardFace, halfText } from '@muvuki/client';
import type { BlackjackView, SevenHalfView } from '@muvuki/shared';

@Component({
  selector: 'app-blackjack-stage',
  imports: [Countdown, PlayerChip, SuitCardFace],
  templateUrl: './blackjack-stage.html',
  styleUrl: './blackjack-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlackjackStage {
  readonly game = input.required<BlackjackView | SevenHalfView>();
  protected readonly halfText = halfText;
  protected readonly i18n = inject(I18n);
}
