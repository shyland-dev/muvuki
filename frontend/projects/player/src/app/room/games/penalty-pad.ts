import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Goal, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { PENALTY, type PenaltyView } from '@muvuki/shared';

@Component({
  selector: 'app-penalty-pad',
  imports: [Countdown, Goal, PlayerChip],
  templateUrl: './penalty-pad.html',
  styleUrl: './penalty-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PenaltyPad {
  readonly game = input.required<PenaltyView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly dives = PENALTY.dive;
  protected readonly kicking = computed(() =>
    this.game().shots.find(({ kickerId }) => kickerId === this.you()),
  );
  protected readonly keeping = computed(() =>
    this.game().shots.find(({ keeperId }) => keeperId === this.you()),
  );
  protected readonly total = computed(() =>
    this.game().totals.find(({ playerId }) => playerId === this.you()),
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
