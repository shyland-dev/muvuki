import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, HandIcon, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type RpsView } from '@muvuki/shared';

@Component({
  selector: 'app-rps-pad',
  imports: [Countdown, HandIcon, PlayerChip],
  templateUrl: './rps-pad.html',
  styleUrl: './rps-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpsPad {
  readonly game = input.required<RpsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly hands = [0, 1, 2] as const;
  protected readonly pair = computed(() =>
    this.game().pairs.find((pair) => pair.players.includes(this.you())),
  );
  protected readonly seat = computed(() => this.pair()?.players.indexOf(this.you()) ?? -1);
  /** Quem levou você para a torcida. */
  protected readonly idol = computed(
    () => this.game().crews.find((crew) => crew.fans.includes(this.you()))?.playerId,
  );
  protected readonly isOver = computed(() => !!this.pair()?.score.includes(this.game().target));

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
