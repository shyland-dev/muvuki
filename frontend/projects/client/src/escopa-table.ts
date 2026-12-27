import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { EscopaBoard, PairBoard } from '@muvuki/shared';
import { SuitCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';

export const isEscopa = (board: PairBoard): board is EscopaBoard => 'sweeps' in board;

/** A partir daqui as cartas encolhem para caber em duas linhas. */
const FULL = 8;

/** A mesa da Escopa: as cartas abertas, a última jogada e o que cada lado já levou. */
@Component({
  selector: 'mv-escopa-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    <div class="cards" [class.full]="board().table.length > full">
      @for (card of board().table; track card.suit * 20 + card.rank) {
        <mv-suit-card [card]="card" />
      } @empty {
        <span class="empty">{{ t.escopaTable }}</span>
      }
    </div>
    <p class="last">
      @if (board().last; as last) {
        <mv-player mini [playerId]="board().players[last.side]" />
        <mv-suit-card [card]="last.card" />
        @if (last.taken.length) {
          <span>+</span>
          @for (card of last.taken; track $index) {
            <mv-suit-card [card]="card" />
          }
        }
        @if (last.isSweep) {
          <strong>{{ t.escopaSweep }}</strong>
        }
      }
    </p>
    <div class="sides" [class.flat]="!names()">
      @for (side of sides(); track side.id) {
        <span class="side">
          @if (names()) {
            <mv-player [playerId]="side.id" />
          }
          <strong>{{ side.points }}</strong>
          <span>{{ t.escopaCards(side.taken) }}</span>
        </span>
      }
    </div>
  `,
  styles: `
    :host {
      --muvuki-table-card: calc(var(--muvuki-card-width) * 0.75);
      --muvuki-full-card: calc(var(--muvuki-card-width) * 0.52);
      --muvuki-last-card: calc(var(--muvuki-card-width) * 0.45);

      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 3);
      box-sizing: border-box;
      width: 100%;
      padding-top: calc(var(--shy-responsive-unit) * 5);
      padding-right: calc(var(--shy-responsive-unit) * 4);
      padding-bottom: calc(var(--shy-responsive-unit) * 5);
      padding-left: calc(var(--shy-responsive-unit) * 4);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: #14503a;
      color: #ffffff;
    }
    .cards {
      --muvuki-card-width: var(--muvuki-table-card);

      display: grid;
      grid-template-columns: repeat(auto-fit, var(--muvuki-card-width));
      row-gap: calc(var(--shy-responsive-unit) * 3);
      column-gap: calc(var(--shy-responsive-unit) * 3);
      align-content: center;
      justify-content: center;
      /* Duas linhas de cartas: a mesa não muda de altura a cada jogada. */
      min-height: calc(var(--muvuki-table-card) * 2.8 + var(--shy-responsive-unit) * 3);
      line-height: 0;
    }
    .full {
      --muvuki-card-width: var(--muvuki-full-card);
    }
    .empty {
      grid-column-start: 1;
      grid-column-end: -1;
      color: rgba(255, 255, 255, 0.75);
      line-height: 1.3;
      text-align: center;
      white-space: nowrap;
    }
    .last {
      --muvuki-card-width: var(--muvuki-last-card);

      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 2);
      align-items: center;
      justify-content: center;
      min-height: calc(var(--muvuki-last-card) * 1.4);
      margin-top: 0;
      margin-bottom: 0;
    }
    .last strong {
      color: #ffd23f;
    }
    .sides {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }
    .side {
      display: grid;
      justify-items: center;
      min-width: 0;
      line-height: 1.3;
    }
    /* Sem os nomes, os pontos e as cartas cabem na mesma linha. */
    .flat .side {
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 4);
      align-items: center;
      justify-content: center;
    }
    .side mv-player {
      max-width: 100%;
    }
    .side strong {
      font-size: 130%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscopaTable {
  readonly board = input.required<EscopaBoard>();
  readonly names = input(false, { transform: booleanAttribute });
  protected readonly full = FULL;
  protected readonly i18n = inject(I18n);
  protected readonly sides = computed(() => {
    const { players, points, taken } = this.board();
    return players.map((id, side) => ({ id, points: points[side]!, taken: taken[side]! }));
  });
}
