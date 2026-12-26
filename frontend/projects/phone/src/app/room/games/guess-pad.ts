import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, RoomSocket, formatNumber, formatTime } from '@muvuki/client';
import type { GuessView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-guess-pad',
  imports: [ButtonComponent, Countdown, FormFieldComponent, FormsModule, InputComponent],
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
  protected readonly formatNumber = formatNumber;
  protected readonly formatTime = formatTime;
  private readonly socket = inject(RoomSocket);
  private readonly round = computed(() => this.game().round);
  /** Esvazia a cada rodada. */
  protected readonly text = linkedSignal({ source: this.round, computation: () => '' });
  protected readonly value = computed(() => {
    const text = this.text().trim().replace(',', '.');
    return text && Number.isFinite(Number(text)) ? Number(text) : null;
  });
  protected readonly entry = computed(() => {
    const you = this.socket.room()?.you;
    return this.game().result?.entries.find((entry) => entry.playerId === you) ?? null;
  });

  protected send(): void {
    const value = this.value();
    if (value !== null) this.socket.act({ type: 'guess', value });
  }
}
