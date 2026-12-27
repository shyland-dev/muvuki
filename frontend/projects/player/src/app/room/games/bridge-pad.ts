import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, GlassBridge, I18n, RoomSocket } from '@muvuki/client';
import { type BridgeView } from '@muvuki/shared';

@Component({
  selector: 'app-bridge-pad',
  imports: [Countdown, GlassBridge],
  templateUrl: './bridge-pad.html',
  styleUrl: './bridge-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BridgePad {
  readonly game = input.required<BridgeView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly walker = computed(() =>
    this.game().walkers.find(({ playerId }) => playerId === this.you()),
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
