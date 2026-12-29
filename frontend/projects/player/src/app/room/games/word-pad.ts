import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import { WORD_LENGTH, WORD_TRIES, type WordMark, type WordView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-word-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './word-pad.html',
  styleUrl: './word-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordPad {
  readonly game = input.required<WordView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly length = WORD_LENGTH;
  protected readonly maxTries = WORD_TRIES;
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you())!,
  );
  protected readonly text = resetOn(
    () => `${this.game().round}-${this.game().yourTries.length}`,
    () => '',
  );
  protected readonly valid = computed(() => /^\p{L}{5}$/u.test(this.text().trim()));

  protected readonly rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => row.split(''));
  /** O melhor que já se sabe de cada letra usada. */
  protected readonly marks = computed(() => {
    const marks: Record<string, WordMark> = {};
    this.game().yourTries.forEach((word, row) =>
      word.split('').forEach((letter, index) => {
        const mark = this.board().marks[row]?.[index] ?? 0;
        marks[letter] = Math.max(marks[letter] ?? 0, mark) as WordMark;
      }),
    );
    return marks;
  });

  protected readonly hasMouse = matchMedia('(pointer: fine)').matches;

  protected press(letter: string): void {
    this.text.update((text) => (text.trim() + letter).slice(0, WORD_LENGTH));
  }

  protected erase(): void {
    this.text.update((text) => text.trim().slice(0, -1));
  }

  protected send(): void {
    if (this.valid()) this.socket.act({ type: 'word', word: this.text().trim() });
  }
}
