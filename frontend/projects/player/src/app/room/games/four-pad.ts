import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, FourBoardView, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type FourView } from '@muvuki/shared';

@Component({
  selector: 'app-four-pad',
  imports: [Countdown, FourBoardView, PlayerChip],
  templateUrl: './four-pad.html',
  styleUrl: './four-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FourPad {
  readonly game = input.required<FourView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.players.includes(this.you())),
  );
  protected readonly rival = computed(
    () => this.board()?.players.find((id) => id !== this.you()) ?? '',
  );
  protected readonly isYourTurn = computed(() => {
    const board = this.board();
    return !!board && board.result === null && board.players[board.turn] === this.you();
  });

  protected drop(column: number): void {
    this.socket.act({ type: 'choose', round: this.board()!.moves, option: column });
  }
}
