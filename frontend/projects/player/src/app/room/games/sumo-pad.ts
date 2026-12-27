import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Arrow, Countdown, I18n, PlayerChip, RoomSocket, resetOn, SumoRing } from '@muvuki/client';
import { SUMO, type SumoView } from '@muvuki/shared';

@Component({
  selector: 'app-sumo-pad',
  imports: [SumoRing, Arrow, Countdown, PlayerChip],
  templateUrl: './sumo-pad.html',
  styleUrl: './sumo-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SumoPad {
  readonly game = input.required<SumoView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly slots = Array.from({ length: SUMO.moves }, (_, index) => index);
  /** 4 é ficar parado. */
  protected readonly moves = [0, 1, 2, 3, 4];
  protected readonly plan = resetOn<readonly number[]>(
    () => `${this.game().round}-${this.game().step}`,
    () => [],
  );
  protected readonly isAlive = computed(() => this.game().alive.includes(this.you()));
  protected readonly isSent = computed(() => this.game().planned.includes(this.you()));

  protected add(move: number): void {
    if (this.plan().length === SUMO.moves) return;
    this.plan.update((plan) => [...plan, move]);
    if (this.plan().length === SUMO.moves)
      this.socket.act({ type: 'combo', round: this.game().step, values: [...this.plan()] });
  }

  protected undo(): void {
    this.plan.update((plan) => plan.slice(0, -1));
  }
}
