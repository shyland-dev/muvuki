import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FLEET, type Sea } from '@muvuki/shared';
import { CELL_BOARD } from './boards/board-styles';
import { Tiles } from './boards/tiles';
import { I18n } from './i18n/i18n';

/** Um dos mares da Batalha Naval. Com `playable`, cada casa livre é um botão. */
@Component({
  selector: 'mv-sea',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="columns" [fills]="fills()" />
    <div class="cells">
      @for (cell of cells(); track $index) {
        <button
          type="button"
          [class.ship]="cell.ship"
          [class.last]="last().includes($index)"
          [class.yours]="yours().includes($index)"
          [disabled]="!playable() || cell.shot || aims().includes($index)"
          [attr.aria-label]="i18n.text().conquestCell(row($index), ($index % columns) + 1)"
          (click)="pick.emit($index)"
        >
          @if (cell.shot || aims().includes($index)) {
            <svg viewBox="0 0 20 20" aria-hidden="true">
              @if (!cell.shot) {
                <path d="M10 2V7M10 13V18M2 10H7M13 10H18" stroke="currentColor" stroke-width="3" />
                <circle
                  cx="10"
                  cy="10"
                  r="6.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                />
              } @else if (cell.hit) {
                <circle cx="10" cy="10" r="8" fill="var(--muvuki-ink-0)" />
                <path
                  d="M6 6L14 14M14 6L6 14"
                  stroke="white"
                  stroke-width="2.5"
                  stroke-linecap="round"
                />
              } @else {
                <circle cx="10" cy="10" r="3.5" fill="white" opacity="0.7" />
              }
            </svg>
          }
        </button>
      }
    </div>
  `,
  styles: `
    ${CELL_BOARD}
    .cells {
      grid-template-columns: repeat(8, var(--muvuki-cell-size));
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .yours {
      color: var(--muvuki-accent-text);
    }
    .last svg {
      animation-name: sea-splash;
      animation-duration: 600ms;
      animation-fill-mode: backwards;
    }
    @keyframes sea-splash {
      from {
        transform: scale(2.2);
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeaMap {
  readonly sea = input.required<Sea>();
  readonly last = input<readonly number[]>([]);
  readonly aims = input<readonly number[]>([]);
  readonly yours = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly columns = FLEET.columns;
  protected readonly row = (cell: number) => Math.floor(cell / FLEET.columns) + 1;
  protected readonly fills = computed(() =>
    this.cells().map(({ ship, sunk, shot }, cell) => {
      if (sunk) return '#5b3044';
      if (ship) return '#b9b3c9';
      return this.playable() && !shot && !this.aims().includes(cell) ? '#2a68b3' : '#1d4f8c';
    }),
  );
  protected readonly cells = computed(() => {
    const { shots, ships } = this.sea();
    return Array.from({ length: FLEET.columns * FLEET.rows }, (_, index) => {
      const shot = shots.find((item) => item.cell === index);
      const ship = ships.find((item) => item.cells.includes(index));
      return { shot: !!shot, hit: !!shot?.hit, ship: !!ship, sunk: !!ship?.sunk };
    });
  });
}
