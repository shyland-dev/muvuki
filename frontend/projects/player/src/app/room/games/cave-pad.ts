import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CavePath, Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type CaveView } from '@muvuki/shared';

@Component({
  selector: 'app-cave-pad',
  imports: [CavePath, Countdown, PlayerChip],
  templateUrl: './cave-pad.html',
  styleUrl: './cave-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CavePad {
  readonly game = input.required<CaveView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isInside = computed(() => this.game().inside.includes(this.you()));
  protected readonly saved = computed(
    () => this.game().banks.find(({ playerId }) => playerId === this.you())?.gems ?? 0,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
