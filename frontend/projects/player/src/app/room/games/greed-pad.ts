import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Die, GreedTable, I18n, RoomSocket, greedDice } from '@muvuki/client';
import type { GreedView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-greed-pad',
  imports: [ButtonComponent, Countdown, Die, GreedTable],
  templateUrl: './greed-pad.html',
  styleUrl: './greed-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GreedPad {
  readonly game = input.required<GreedView>();
  protected readonly greedDice = greedDice;
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  /** Dados da próxima rolagem: se todos contaram, voltam os seis. */
  protected readonly left = computed(
    () => this.seat()?.kept.filter((isKept) => !isKept).length || 6,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.seat()!.step, option });
  }
}
