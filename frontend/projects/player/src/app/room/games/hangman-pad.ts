import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Gallows, I18n, PlayerChip, RoomSocket, isTyping } from '@muvuki/client';
import { HANGMAN, type HangmanView } from '@muvuki/shared';

@Component({
  selector: 'app-hangman-pad',
  imports: [Countdown, Gallows, PlayerChip],
  templateUrl: './hangman-pad.html',
  styleUrl: './hangman-pad.scss',
  host: { '(window:keydown)': 'type($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HangmanPad {
  readonly game = input.required<HangmanView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly letters = HANGMAN.letters.split('');
  protected readonly maxMisses = HANGMAN.misses;
  protected readonly board = computed(() =>
    this.game().boards.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly isDone = computed(() => {
    const board = this.board();
    return !board || board.misses === HANGMAN.misses || board.found === this.game().length;
  });
  /** As que estavam na palavra, sem o acento. */
  protected readonly right = computed(() =>
    this.game()
      .yourWord.join('')
      .normalize('NFD')
      .replace(/[^A-Z]/g, ''),
  );

  protected type(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isTyping(event)) return;
    const option = event.key.length === 1 ? this.letters.indexOf(event.key.toUpperCase()) : -1;
    const isOpen = this.game().phase === 'answering' && !this.isDone();
    if (option >= 0 && isOpen && !this.game().yourLetters.includes(option)) this.choose(option);
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
