import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { LIMITS, type BluffView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-bluff-pad',
  imports: [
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
  private readonly socket = inject(RoomSocket);
  protected readonly lieLength = LIMITS.lieLength;
  protected readonly lie = signal('');
  protected readonly entry = computed(() => {
    const you = this.socket.room()?.you;
    return this.game().result?.entries.find((entry) => entry.playerId === you) ?? null;
  });

  protected send(): void {
    const text = this.lie().trim();
    if (!text) return;
    this.socket.act({ type: 'lie', text });
    this.lie.set('');
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
