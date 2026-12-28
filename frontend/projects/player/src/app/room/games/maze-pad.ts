import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Arrow, Countdown, I18n, RoomSocket, MazeMap, PlayerChip } from '@muvuki/client';
import { type MazeView } from '@muvuki/shared';

@Component({
  selector: 'app-maze-pad',
  imports: [MazeMap, PlayerChip, Arrow, Countdown],
  templateUrl: './maze-pad.html',
  styleUrl: './maze-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazePad {
  readonly game = input.required<MazeView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly directions = [0, 1, 2, 3];
  protected readonly yours = computed(() => {
    const you = this.socket.room()?.you ?? '';
    return this.directions.filter((direction) => this.game().holders[direction]!.includes(you));
  });

  protected move(direction: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option: direction });
  }
}
