import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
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
  protected readonly i18n = inject(I18n);
  protected readonly rows = Array.from({ length: WORD_TRIES }, (_, index) => index);
  protected readonly columns = Array.from({ length: WORD_LENGTH }, (_, index) => index);
}
