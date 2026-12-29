import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Countdown,
  I18n,
  LetterRing,
  PlayerChip,
  RoomSocket,
  resetOn,
  AutoFocus,
} from '@muvuki/client';
import type { LettersView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-letters-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    LetterRing,
    PlayerChip,
  ],
  templateUrl: './letters-pad.html',
  styleUrl: './letters-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LettersPad {
  readonly game = input.required<LettersView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isYours = computed(() => this.game().turn === this.you());
  protected readonly place = computed(
    () => this.game().places.find(({ playerId }) => playerId === this.you())?.place,
  );
  protected readonly word = resetOn(
    () => this.game().step,
    () => '',
  );
  /** A primeira letra, sem acento, como o servidor a lê. */
  private readonly letter = computed(
    () =>
      this.word()
        .toLocaleUpperCase('pt-BR')
        .normalize('NFD')
        .replace(/[^\p{L}\p{N}]/gu, '')[0] ?? '',
  );
  /** Por que a palavra não serve. Vazio: serve, ou ainda não começou. */
  protected readonly problem = computed(() => {
    const letter = this.letter();
    const t = this.i18n.text();
    if (!letter) return '';
    const found = this.game().letters.find((item) => item.letter === letter);
    if (!found) return t.lettersBad(letter);
    return found.used ? t.lettersUsed(letter) : '';
  });
  protected readonly canSend = computed(() => this.word().trim().length > 1 && !this.problem());

  protected send(): void {
    if (this.canSend()) this.socket.act({ type: 'word', word: this.word().trim() });
  }

  protected veto(): void {
    this.socket.act({ type: 'choose', round: this.game().step, option: 0 });
  }
}
