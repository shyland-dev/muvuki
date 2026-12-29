import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { BriscolaBoard, PairBoard } from '@muvuki/shared';
import { SuitCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';

export const isBriscola = (board: PairBoard): board is BriscolaBoard => 'trump' in board;

/** A mesa da Bisca: o trunfo com o monte e, de cada lado, a carta jogada e os pontos. */
@Component({
  selector: 'mv-briscola-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    @for (side of sides(); track side.id) {
      <div class="side" [class.won]="side.isWinner">
        @if (names()) {
          <mv-player [playerId]="side.id" />
        }
        <span class="slot" [style.color]="side.color">
          @if (side.card; as card) {
            <mv-suit-card [card]="card" />
          }
        </span>
        <strong>{{ side.points }}</strong>
      </div>
    }
    <div class="side stock">
      @if (names()) {
        <span>{{ t.briscolaTrump }}</span>
      }
      <span class="slot" [class.gone]="!board().deck"><mv-suit-card [card]="board().trump" /></span>
      <span>{{ t.briscolaDeck(board().deck) }}</span>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: end;
      box-sizing: border-box;
      width: 100%;
      padding-top: calc(var(--shy-responsive-unit) * 6);
      padding-right: calc(var(--shy-responsive-unit) * 4);
      padding-bottom: calc(var(--shy-responsive-unit) * 6);
      padding-left: calc(var(--shy-responsive-unit) * 4);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: #14503a;
      color: #ffffff;
    }
    .side {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 4);
      justify-items: center;
      min-width: 0;
    }
    .side mv-player {
      max-width: 100%;
    }
    .slot {
      box-sizing: border-box;
      width: calc(var(--muvuki-card-width) * 1.12);
      height: calc(var(--muvuki-card-width) * 1.52);
      padding-top: calc(var(--muvuki-card-width) * 0.06);
      padding-left: calc(var(--muvuki-card-width) * 0.06);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 4);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 4);
      background-color: rgba(0, 0, 0, 0.25);
      line-height: 0;
      text-align: left;
    }
    /* A mesma altura de linha nas três colunas deixa as cartas alinhadas. */
    .side > :last-child {
      line-height: 1.3;
      white-space: nowrap;
    }
    .side > strong:last-child {
      font-size: 130%;
      line-height: 1;
    }
    .won .slot {
      background-color: currentColor;
    }
    /* O trunfo já foi comprado, mas o naipe continua valendo. */
    .gone mv-suit-card {
      opacity: 0.7;
    }
    .stock {
      color: rgba(255, 255, 255, 0.75);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BriscolaTable {
  readonly board = input.required<BriscolaBoard>();
  readonly names = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly sides = computed(() => {
    const { players, trick, last, points } = this.board();
    return players.map((id, side) => ({
      id,
      color: this.socket.colorOf(id),
      // A vaza anterior fica à vista até alguém abrir a seguinte.
      card: trick ? (trick.side === side ? trick.card : null) : (last?.cards[side] ?? null),
      isWinner: !trick && last?.winner === side,
      points: points[side]!,
    }));
  });
}
