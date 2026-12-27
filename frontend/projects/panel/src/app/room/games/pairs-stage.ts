import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  FourBoardView,
  I18n,
  PlayerChip,
  RoomSocket,
  TableBoardView,
  UltimateBoardView,
  isTable,
  isUltimate,
} from '@muvuki/client';
import type { DuelBoardView, PairBoard, TableView } from '@muvuki/shared';

/** Jogos em duplas: todos os tabuleiros ao mesmo tempo, cada um com a moldura de quem está na vez. */
@Component({
  selector: 'app-pairs-stage',
  imports: [Countdown, FourBoardView, PlayerChip, TableBoardView, UltimateBoardView],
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
  /** Só existe com um tabuleiro de Xadrez, Damas ou Reversi. */
  protected readonly table = computed(() => this.game().id as TableView['id']);

  /** Da vez ou, no fim, de quem venceu. */
  protected colorOf({ players, turn, result }: PairBoard): string {
    return result === 'draw' ? 'transparent' : this.socket.colorOf(players[result ?? turn]);
  }
}
