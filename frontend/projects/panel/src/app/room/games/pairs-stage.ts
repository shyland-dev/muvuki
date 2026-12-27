import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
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

/** Jogos em duplas: todos os tabuleiros ao mesmo tempo, cada um com a moldura de quem está na vez. */
@Component({
  selector: 'app-pairs-stage',
  imports: [Countdown, FourBoardView, PlayerChip, UltimateBoardView],
  templateUrl: './pairs-stage.html',
  styleUrl: './pairs-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PairsStage {
  readonly game = input.required<FourView | UltimateView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly isUltimate = isUltimate;

  /** Da vez ou, no fim, de quem venceu. */
  protected colorOf({ players, turn, result }: PairBoard): string {
    return result === 'draw' ? 'transparent' : this.socket.colorOf(players[result ?? turn]);
  }
}
