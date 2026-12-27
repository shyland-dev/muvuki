import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Dartboard, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type DartsView } from '@muvuki/shared';

@Component({
  selector: 'app-darts-stage',
  imports: [Countdown, Dartboard, PlayerChip],
  templateUrl: './darts-stage.html',
  styleUrl: './darts-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DartsStage {
  readonly game = input.required<DartsView>();
  protected readonly i18n = inject(I18n);
  protected readonly slots = [0, 1, 2];
  private readonly socket = inject(RoomSocket);
  protected readonly darts = computed(() =>
    this.game().seats.flatMap(({ playerId, darts }) =>
      darts.map((dart) => ({ ...dart, color: this.socket.colorOf(playerId) })),
    ),
  );
  protected readonly ranked = computed(() =>
    [...this.game().seats].sort((a, b) => b.total - a.total),
  );
}
