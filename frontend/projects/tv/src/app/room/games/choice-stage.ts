import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Countdown, PlayerChip, SuitCardFace, formatTime, gameInfo } from '@muvuki/client';
import { type ChoiceView } from '@muvuki/shared';

@Component({
  selector: 'app-choice-stage',
  imports: [Countdown, PlayerChip, SuitCardFace],
  templateUrl: './choice-stage.html',
  styleUrl: './choice-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceStage {
  readonly game = input.required<ChoiceView>();
  protected readonly gameInfo = gameInfo;
  protected readonly formatTime = formatTime;
}
