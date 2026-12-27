import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Gallows, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { HANGMAN, type HangmanView } from '@muvuki/shared';

@Component({
  selector: 'app-hangman-stage',
  imports: [Countdown, Gallows, PlayerChip],
  templateUrl: './hangman-stage.html',
  styleUrl: './hangman-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HangmanStage {
  readonly game = input.required<HangmanView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly maxMisses = HANGMAN.misses;
}
