import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChairsRoom, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import type { ChairsView } from '@muvuki/shared';

@Component({
  selector: 'app-chairs-pad',
  imports: [ChairsRoom, PlayerChip],
  templateUrl: './chairs-pad.html',
  styleUrl: './chairs-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChairsPad {
  readonly game = input.required<ChairsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isIn = computed(() => this.game().alive.includes(this.you()));
  protected readonly isSeated = computed(() =>
    this.game().chairs.some(({ playerId }) => playerId === this.you()),
  );
  protected readonly isEarly = computed(() => this.game().early.includes(this.you()));
  protected readonly place = computed(
    () => this.game().places.find(({ playerId }) => playerId === this.you())?.place,
  );
  protected readonly canSit = computed(() => {
    const { phase } = this.game();
    return this.isIn() && !this.isSeated() && (phase === 'dancing' || phase === 'sitting');
  });

  protected sit(option: number): void {
    // Com a música tocando, um toque já basta para sair atrasado.
    if (this.game().phase === 'dancing' && this.isEarly()) return;
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
