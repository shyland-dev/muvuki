import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, Meter, RoomSocket } from '@muvuki/client';
import { SHIP, type ShipView } from '@muvuki/shared';

@Component({
  selector: 'app-ship-pad',
  imports: [Countdown, Meter],
  templateUrl: './ship-pad.html',
  styleUrl: './ship-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipPad {
  readonly game = input.required<ShipView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly isLast = computed(() => this.game().round === this.game().rounds);
  protected readonly levels = Array.from({ length: SHIP.levels }, (_, index) => index + 1);

  /** Sem nível, é um botão. */
  protected use(control: number, level = 0): void {
    this.socket.act({
      type: 'choose',
      round: this.game().round,
      option: control * 10 + level,
    });
  }
}
