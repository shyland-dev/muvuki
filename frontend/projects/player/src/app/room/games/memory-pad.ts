import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, MemoryBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import type { MemoryView } from '@muvuki/shared';

@Component({
  selector: 'app-memory-pad',
  imports: [Countdown, MemoryBoard, PlayerChip],
  templateUrl: './memory-pad.html',
  styles: `
    :host {
      --muvuki-memory-size: calc(var(--shy-responsive-unit) * 23);

      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MemoryPad {
  readonly game = input.required<MemoryView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly yourTurn = computed(() => this.game().turn === this.you());
  protected readonly entry = computed(() =>
    this.game().pairs.find((entry) => entry.playerId === this.you())!,
  );

  protected flip(card: number): void {
    this.socket.act({ type: 'flip', card });
  }
}
