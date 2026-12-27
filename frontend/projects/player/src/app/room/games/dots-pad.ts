import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, DotsBoard, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import type { DotsView } from '@muvuki/shared';

@Component({
  selector: 'app-dots-pad',
  imports: [Countdown, DotsBoard, PlayerChip],
  templateUrl: './dots-pad.html',
  styleUrl: './dots-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DotsPad {
  readonly game = input.required<DotsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isYours = computed(() => this.game().turn === this.you());
  protected readonly totals = computed(() =>
    [...this.game().totals].sort((a, b) => b.count - a.count),
  );

  protected pick(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
