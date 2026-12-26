import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, RoomSocket } from '@muvuki/client';
import { type SilentView } from '@muvuki/shared';

@Component({
  selector: 'app-silent-pad',
  imports: [Countdown],
  templateUrl: './silent-pad.html',
  styleUrl: './silent-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SilentPad {
  readonly game = input.required<SilentView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);

  protected play(value: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option: value });
  }
}
