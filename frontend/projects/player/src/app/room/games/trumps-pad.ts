import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AnimalCard, Countdown, I18n, PlayerChip, RoomSocket, TrumpsTable } from '@muvuki/client';
import type { TrumpsView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-trumps-pad',
  imports: [AnimalCard, ButtonComponent, Countdown, PlayerChip, TrumpsTable],
  templateUrl: './trumps-pad.html',
  styleUrl: './trumps-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrumpsPad {
  readonly game = input.required<TrumpsView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly isCalling = computed(() => {
    const { phase, callerId } = this.game();
    return phase === 'calling' && callerId === this.socket.room()?.you;
  });

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
