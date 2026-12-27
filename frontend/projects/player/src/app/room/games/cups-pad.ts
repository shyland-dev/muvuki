import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, CupsTable, I18n, RoomSocket } from '@muvuki/client';
import type { CupsView } from '@muvuki/shared';

@Component({
  selector: 'app-cups-pad',
  imports: [Countdown, CupsTable],
  templateUrl: './cups-pad.html',
  styleUrl: './cups-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CupsPad {
  readonly game = input.required<CupsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly points = computed(
    () => this.game().picks?.find(({ playerId }) => playerId === this.you())?.points ?? 0,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
