import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type UniqueView } from '@muvuki/shared';

@Component({
  selector: 'app-unique-pad',
  imports: [Countdown, PlayerChip],
  templateUrl: './unique-pad.html',
  styleUrl: './unique-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UniquePad {
  readonly game = input.required<UniqueView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly numbers = computed(() =>
    Array.from({ length: this.game().max }, (_, index) => index + 1),
  );
  protected readonly yourPoints = computed(
    () => this.game().picks?.find(({ number }) => number === this.game().yourPick)?.points ?? 0,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
