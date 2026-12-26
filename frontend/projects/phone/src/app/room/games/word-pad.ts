import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  input,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { WORD_LENGTH, WORD_TRIES, type WordView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-word-pad',
  imports: [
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
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly length = WORD_LENGTH;
  protected readonly maxTries = WORD_TRIES;
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you())!,
  );
  protected readonly text = linkedSignal({
    source: () => `${this.game().round}-${this.game().yourTries.length}`,
    computation: () => '',
  });
  protected readonly valid = computed(() => /^\p{L}{5}$/u.test(this.text().trim()));

  protected send(): void {
    if (this.valid()) this.socket.act({ type: 'word', word: this.text().trim() });
  }
}
