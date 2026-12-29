import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import type { GuessView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-guess-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './guess-pad.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuessPad {
  readonly game = input.required<GuessView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly round = computed(() => this.game().round);
  /** Esvazia a cada rodada. */
  protected readonly text = linkedSignal({ source: this.round, computation: () => '' });
  /** Trocando um palpite já enviado. */
  protected readonly editing = resetOn(
    () => this.round(),
    () => false,
  );
  protected readonly value = computed(() => this.i18n.parseNumber(this.text()));
  protected readonly entry = computed(() => {
    const you = this.socket.room()?.you;
    return this.game().result?.entries.find((entry) => entry.playerId === you) ?? null;
  });

  protected send(): void {
    const value = this.value();
    if (value === null) return;
    this.socket.act({ type: 'guess', value });
    this.editing.set(false);
  }
}
