import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ColorPads, Countdown, Ink, PlayerChip } from '@muvuki/client';
import { type SequenceView } from '@muvuki/shared';

@Component({
  selector: 'app-sequence-stage',
  imports: [ColorPads, Countdown, Ink, PlayerChip],
  templateUrl: './sequence-stage.html',
  styleUrl: './sequence-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SequenceStage {
  readonly game = input.required<SequenceView>();
}
