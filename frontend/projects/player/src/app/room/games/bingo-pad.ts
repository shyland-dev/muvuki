import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BingoBalls, BingoCard, Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { BINGO, BINGO_LINES, type BingoView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-bingo-pad',
  imports: [BingoBalls, BingoCard, Countdown, PlayerChip, ButtonComponent],
  templateUrl: './bingo-pad.html',
  styleUrl: './bingo-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BingoPad {
  readonly game = input.required<BingoView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly claim = BINGO.claim;
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly line = computed(() => {
    const { yourMarks } = this.game();
    return BINGO_LINES.find((cells) => cells.every((cell) => yourMarks.includes(cell))) ?? [];
  });

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
