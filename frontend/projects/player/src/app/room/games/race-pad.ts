import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RaceMark, RoomSocket, RaceTrack } from '@muvuki/client';
import { RACE, type RaceView } from '@muvuki/shared';

@Component({
  selector: 'app-race-pad',
  imports: [RaceTrack, Countdown, PlayerChip, RaceMark],
  templateUrl: './race-pad.html',
  styleUrl: './race-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RacePad {
  readonly game = input.required<RaceView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly kinds = ['boost', 'trap', 'star', 'swap'] as const;
  protected readonly cell = computed(() => {
    const frame = this.game().frames[this.game().frames.length - 1]!;
    return frame.find(({ playerId }) => playerId === this.you())?.cell ?? 0;
  });
  protected readonly total = RACE.cells;
  /** Cada número, com o que há na casa em que ele termina se ninguém repetir. */
  protected readonly numbers = computed(() =>
    Array.from({ length: RACE.highest }, (_, index) => ({
      value: index + 1,
      kind: this.game().track[this.cell() + index + 1] ?? null,
    })),
  );
  protected readonly yours = computed(() =>
    this.game().picks.find(({ playerId }) => playerId === this.you()),
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
