import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, MinesBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import type { MinesView } from '@muvuki/shared';

@Component({
  selector: 'app-mines-stage',
  imports: [Countdown, MinesBoard, PlayerChip],
  templateUrl: './mines-stage.html',
  styleUrl: './mines-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinesStage {
  readonly game = input.required<MinesView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly colors = computed(() =>
    this.game().players.map((id) => this.socket.colorOf(id)),
  );
  protected readonly totals = computed(() =>
    [...this.game().totals].sort((a, b) => b.count - a.count),
  );
}
