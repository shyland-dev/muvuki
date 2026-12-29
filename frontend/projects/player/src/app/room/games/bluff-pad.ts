import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import { LIMITS, type BluffView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-bluff-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './bluff-pad.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BluffPad {
  readonly game = input.required<BluffView>();
  protected readonly i18n = inject(I18n);
  protected readonly text = computed(() => {
    const t = this.i18n.text();
    return this.game().id === 'bluff'
      ? {
          write: t.bluffWrite,
          vote: t.bluffVote,
          legend: t.bluffLegend,
          votes: t.fooled,
          yours: t.yourLie,
          hint: t.lieHint,
          length: LIMITS.lieLength,
        }
      : {
          write: t.quipsWrite,
          vote: t.quipsVote,
          legend: t.quipsLegend,
          votes: t.liked,
          yours: t.yourQuip,
          hint: t.quipHint,
          length: LIMITS.quipLength,
        };
  });
  private readonly socket = inject(RoomSocket);
  protected readonly entry = computed(() => {
    const you = this.socket.room()?.you;
    return this.game().result?.entries.find((entry) => entry.playerId === you) ?? null;
  });

  private readonly sent = computed(() => `${this.game().round}-${this.game().yourLie}`);
  /** Só esvazia depois que o servidor aceita: um texto recusado continua no campo. */
  protected readonly lie = resetOn(this.sent, () => '');
  /** Trocando um texto já enviado. */
  protected readonly editing = resetOn(this.sent, () => false);

  protected edit(): void {
    this.lie.set(this.game().yourLie ?? '');
    this.editing.set(true);
  }

  protected send(): void {
    if (this.game().phase !== 'writing') return;
    const text = this.lie().trim();
    if (!text) return;
    // O servidor guarda as mentiras em maiúsculas.
    const isSame = text.toUpperCase() === this.game().yourLie?.toUpperCase();
    if (isSame) this.editing.set(false);
    else this.socket.act({ type: 'lie', text });
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
