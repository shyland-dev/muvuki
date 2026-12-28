import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { BombIcon, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import type { BombView } from '@muvuki/shared';

@Component({
  selector: 'app-bomb-pad',
  imports: [BombIcon, PlayerChip],
  templateUrl: './bomb-pad.html',
  styleUrl: './bomb-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BombPad {
  readonly game = input.required<BombView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly holding = computed(() => this.game().holder === this.you());
  protected readonly entry = computed(
    () => this.game().entries?.find((entry) => entry.playerId === this.you()) ?? null,
  );

  /** Espera depois de um erro. */
  protected readonly locked = signal(false);

  constructor() {
    effect((onCleanup) => {
      const { lockedMs } = this.game();
      this.locked.set(lockedMs > 0);
      const timer = setTimeout(() => this.locked.set(false), lockedMs);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
