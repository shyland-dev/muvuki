import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, MinesBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import type { MinesView } from '@muvuki/shared';

@Component({
  selector: 'app-mines-pad',
  imports: [Countdown, MinesBoard, PlayerChip],
  templateUrl: './mines-pad.html',
  styleUrl: './mines-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinesPad {
  readonly game = input.required<MinesView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly colors = computed(() =>
    this.game().players.map((id) => this.socket.colorOf(id)),
  );
  protected readonly isYours = computed(() => this.game().turn === this.you());
  protected readonly totals = computed(() =>
    [...this.game().totals].sort((a, b) => b.count - a.count),
  );

  protected pick(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
