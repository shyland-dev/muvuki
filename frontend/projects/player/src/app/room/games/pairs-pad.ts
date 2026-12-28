import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  BriscolaTable,
  Countdown,
  EscopaTable,
  FourBoardView,
  I18n,
  MancalaBoardView,
  MillBoardView,
  PlayerChip,
  RoomSocket,
  SuitCardFace,
  TableBoardView,
  UltimateBoardView,
  isBriscola,
  isEscopa,
  isMancala,
  isMill,
  isTable,
  isUltimate,
  resetOn,
} from '@muvuki/client';
import type { DuelBoardView, MancalaBoard, PairBoard, TableView } from '@muvuki/shared';

@Component({
  selector: 'app-pairs-pad',
  imports: [
    BriscolaTable,
    Countdown,
    EscopaTable,
    FourBoardView,
    MancalaBoardView,
    MillBoardView,
    PlayerChip,
    SuitCardFace,
    TableBoardView,
    UltimateBoardView,
  ],
  templateUrl: './pairs-pad.html',
  styleUrl: './pairs-pad.scss',
  host: {
    '[class.tall]': "!['four', 'mancala', 'briscola', 'escopa'].includes(game().id) && !!board()",
    '[class.cards]': "['briscola', 'escopa'].includes(game().id) && !!board()",
  },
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
  protected readonly isBriscola = isBriscola;
  protected readonly isEscopa = isEscopa;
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

  /** As cartas da Bisca e da Escopa. */
  protected readonly hand = computed(() => {
    const game = this.game();
    return game.id === 'briscola' || game.id === 'escopa' ? game.yourHand : [];
  });
  /** A carta da Escopa à espera de decidir o que leva. */
  protected readonly picked = resetOn<number | null>(
    computed(() => this.board()?.moves),
    () => null,
  );
  /** Tudo o que cada carta da mão pode levar. */
  protected readonly takes = computed(() => {
    const game = this.game();
    const board = this.board();
    if (game.id !== 'escopa' || !board || !isEscopa(board)) return [];
    const plays = game.yourPlays.map(({ card, takes }, option) => ({
      card,
      option,
      cards: takes.map((cell) => board.table[cell]!),
    }));
    return game.yourHand.map((_, index) => plays.filter(({ card }) => card === index));
  });

  protected playCard(index: number): void {
    const plays = this.takes()[index]!;
    if (plays.length === 1) this.play(plays[0]!.option);
    else this.picked.set(index);
  }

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
