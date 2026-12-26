import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Countdown, PlayerChip, formatTime } from '@muvuki/client';
import { WORD_LENGTH, WORD_TRIES, type WordView } from '@muvuki/shared';

@Component({
  selector: 'app-word-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './word-stage.html',
  styleUrl: './word-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordStage {
  readonly game = input.required<WordView>();
  protected readonly formatTime = formatTime;
  protected readonly rows = Array.from({ length: WORD_TRIES }, (_, index) => index);
  protected readonly columns = Array.from({ length: WORD_LENGTH }, (_, index) => index);
}
