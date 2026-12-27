import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  FourBoardView,
  I18n,
  MancalaBoardView,
  MillBoardView,
  PlayerChip,
  RoomSocket,
  TableBoardView,
  UltimateBoardView,
  isMancala,
  isMill,
  isTable,
  isUltimate,
} from '@muvuki/client';
import type { DuelBoardView, MancalaBoard, PairBoard, TableView } from '@muvuki/shared';

@Component({
  selector: 'app-pairs-pad',
  imports: [
    Countdown,
    FourBoardView,
    MancalaBoardView,
    MillBoardView,
    PlayerChip,
    TableBoardView,
    UltimateBoardView,
  ],
  templateUrl: './pairs-pad.html',
  styleUrl: './pairs-pad.scss',
  host: { '[class.tall]': "game().id !== 'four' && game().id !== 'mancala' && !!board()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PairsPad {
  readonly game = input.required<DuelBoardView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isUltimate = isUltimate;
  protected readonly isTable = isTable;
  protected readonly isMancala = isMancala;
  protected readonly isMill = isMill;
  /** Só existe com um tabuleiro de Xadrez, Damas ou Reversi. */
  protected readonly table = computed(() => this.game().id as TableView['id']);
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

  /** O que a última jogada de Mancala rendeu. */
  protected news({ again, captured }: MancalaBoard): string {
    const text = this.i18n.text();
    if (again) return text.mancalaAgain;
    return captured ? text.mancalaTook(captured) : '';
  }
}
