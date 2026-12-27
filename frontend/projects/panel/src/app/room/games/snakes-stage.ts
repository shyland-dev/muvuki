import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, SnakesArena } from '@muvuki/client';
import type { SnakesView } from '@muvuki/shared';

@Component({
  selector: 'app-snakes-stage',
  imports: [Countdown, PlayerChip, SnakesArena],
  templateUrl: './snakes-stage.html',
  styleUrl: './snakes-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnakesStage {
  readonly game = input.required<SnakesView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly paths = computed(() =>
    this.game().snakes.map(({ path, place }) => (place && place > 1 ? [] : path)),
  );
  protected readonly colors = computed(() =>
    this.game().snakes.map(({ playerId }) => this.socket.colorOf(playerId)),
  );
  protected readonly order = computed(() =>
    [...this.game().snakes].sort((a, b) => (a.place ?? 0) - (b.place ?? 0)),
  );
}
