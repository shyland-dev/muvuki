import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, DonkeyTable, I18n, PlayerChip, RoomSocket, SuitCardFace } from '@muvuki/client';
import { DONKEY, type DonkeyView } from '@muvuki/shared';

@Component({
  selector: 'app-donkey-pad',
  imports: [Countdown, DonkeyTable, PlayerChip, SuitCardFace],
  templateUrl: './donkey-pad.html',
  styleUrl: './donkey-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonkeyPad {
  readonly game = input.required<DonkeyView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly slam = DONKEY.slam;
  protected readonly place = computed(() => this.game().slams.indexOf(this.you()) + 1);
  /** Quem recebe a sua carta. */
  protected readonly nextId = computed(() => {
    const { seats } = this.game();
    const index = seats.findIndex(({ playerId }) => playerId === this.you());
    return seats[(index + 1) % seats.length]!.playerId;
  });
  protected readonly letters = computed(
    () => this.game().seats.find(({ playerId }) => playerId === this.you())?.letters ?? 0,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
