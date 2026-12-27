import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  FourBoardView,
  I18n,
  PlayerChip,
  RoomSocket,
  UltimateBoardView,
  isUltimate,
} from '@muvuki/client';
import type { FourView, PairBoard, UltimateView } from '@muvuki/shared';

@Component({
  selector: 'app-pairs-pad',
  imports: [Countdown, FourBoardView, PlayerChip, UltimateBoardView],
  templateUrl: './pairs-pad.html',
  styleUrl: './pairs-pad.scss',
  host: { '[class.tall]': "game().id === 'ultimate' && !!board()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PairsPad {
  readonly game = input.required<FourView | UltimateView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isUltimate = isUltimate;
  protected readonly board = computed(() =>
    (this.game().boards as readonly PairBoard[]).find((board) =>
      board.players.includes(this.you()),
    ),
  );
  protected readonly rival = computed(
    () => this.board()?.players.find((id) => id !== this.you()) ?? '',
  );
  protected readonly isYourTurn = computed(() => {
    const board = this.board();
    return !!board && board.result === null && board.players[board.turn] === this.you();
  });

  protected play(option: number): void {
    this.socket.act({ type: 'choose', round: this.board()!.moves, option });
  }
}
