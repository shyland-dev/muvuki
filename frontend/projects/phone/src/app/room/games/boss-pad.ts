import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ColorPads, Countdown, I18n, Meter, RoomSocket } from '@muvuki/client';
import type { BossView } from '@muvuki/shared';

@Component({
  selector: 'app-boss-pad',
  imports: [ColorPads, Countdown, Meter],
  templateUrl: './boss-pad.html',
  styleUrl: './boss-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BossPad {
  readonly game = input.required<BossView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly defended = computed(() => this.game().defended.includes(this.you()));
  protected readonly fighter = computed(() =>
    this.game().fighters.find((fighter) => fighter.playerId === this.you()),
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
