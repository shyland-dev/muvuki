import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ColorCardFace, Countdown, Ink, PlayerChip } from '@muvuki/client';
import { INKS, type LastCardView } from '@muvuki/shared';

@Component({
  selector: 'app-last-card-stage',
  imports: [ColorCardFace, Countdown, Ink, PlayerChip],
  templateUrl: './last-card-stage.html',
  styleUrl: './last-card-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LastCardStage {
  readonly game = input.required<LastCardView>();
  protected readonly inks = INKS;
}
