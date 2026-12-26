import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Countdown, PlayerChip, SuitCardFace } from '@muvuki/client';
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
}
