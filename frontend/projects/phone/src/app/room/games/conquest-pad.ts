import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, RoomSocket, Territory } from '@muvuki/client';
import { type ConquestView } from '@muvuki/shared';
import { QuickChallengePad } from './quick-challenge';

@Component({
  selector: 'app-conquest-pad',
  imports: [Countdown, QuickChallengePad, Territory],
  templateUrl: './conquest-pad.html',
  styleUrl: './conquest-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConquestPad {
  readonly game = input.required<ConquestView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly team = computed(() =>
    this.game().sides[1].includes(this.socket.room()?.you ?? '') ? 1 : 0,
  );

  protected take(cell: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option: cell });
  }
}
