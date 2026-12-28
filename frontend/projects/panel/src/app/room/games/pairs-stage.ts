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
  TableBoardView,
  UltimateBoardView,
  isBriscola,
  isEscopa,
  isMancala,
  isMill,
  isTable,
  isUltimate,
} from '@muvuki/client';
import type { DuelBoardView, MancalaBoard, PairBoard, TableView } from '@muvuki/shared';

/** Jogos em duplas: todos os tabuleiros ao mesmo tempo, cada um com a moldura de quem está na vez. */
@Component({
  selector: 'app-pairs-stage',
  imports: [
    BriscolaTable,
    Countdown,
    EscopaTable,
    FourBoardView,
    MancalaBoardView,
    MillBoardView,
    PlayerChip,
    TableBoardView,
    UltimateBoardView,
  ],
  templateUrl: './pairs-stage.html',
  styleUrl: './pairs-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PairsStage {
  readonly game = input.required<DuelBoardView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly isUltimate = isUltimate;
  protected readonly isTable = isTable;
  protected readonly isMancala = isMancala;
  protected readonly isMill = isMill;
  protected readonly isBriscola = isBriscola;
  protected readonly isEscopa = isEscopa;
  /** Só existe com um tabuleiro de Xadrez, Damas ou Reversi. */
  protected readonly table = computed(() => this.game().id as TableView['id']);

  /** Da vez ou, no fim, de quem venceu. */
  protected colorOf({ players, turn, result }: PairBoard): string {
    return result === 'draw' ? 'transparent' : this.socket.colorOf(players[result ?? turn]);
  }

  /** O que a última jogada de Mancala rendeu. */
  protected news({ again, captured }: MancalaBoard): string {
    const text = this.i18n.text();
    if (again) return text.mancalaAgain;
    return captured ? text.mancalaTook(captured) : '';
  }
}
