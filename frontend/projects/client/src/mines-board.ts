import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { MINES } from '@muvuki/shared';
import { BOARD } from './boards/board-styles';
import { Tiles } from './boards/tiles';
import { I18n } from './i18n/i18n';

/** Uma cor por número, como no jogo original. */
const NUMBERS = ['', '#8fc7ff', '#7be08a', '#ff8f8f', '#c9a6ff', '#ffb454', '#6fe3d6', '#fff', '#bbb']; // prettier-ignore

/** O campo do Campo Minado. A mina achada fica com a cor de quem a achou. */
@Component({
  selector: 'mv-mines-board',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="side()" [fills]="fills()" [rings]="rings()" />
    <div class="cells" [style.grid-template-columns]="columns()">
      @for (value of cells(); track $index) {
        <button
          type="button"
          [disabled]="!active() || value !== hidden"
          [style.color]="value >= found ? null : numbers[value]"
          [attr.aria-label]="i18n.text().minesCell(rowOf($index), ($index % side()) + 1)"
          (click)="pick.emit($index)"
        >
          @if (value >= found) {
            <svg viewBox="0 0 24 24">
              <path
                d="M12 3v18M3 12h18M5.500 5.500l13 13M18.500 5.500l-13 13"
                stroke="var(--muvuki-outline)"
                stroke-width="2"
                stroke-linecap="round"
              />
              <circle cx="12" cy="12" r="6" fill="var(--muvuki-outline)" />
              <circle cx="10" cy="10" r="1.800" fill="white" />
            </svg>
          } @else if (value > 0) {
            <span>{{ value }}</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    ${BOARD}
    .cells {
      display: grid;
    }

    button {
      font-size: var(--muvuki-mine-font, calc(var(--shy-responsive-unit) * 10));
      font-weight: 700;
      line-height: 1;
      -webkit-tap-highlight-color: transparent;
    }

    span {
      position: absolute;
      top: 50%;
      right: 0;
      left: 0;
      transform: translateY(-50%);
    }

    button > svg {
      top: 14%;
      left: 14%;
      width: 72%;
      height: 72%;
      animation-name: muvuki-pop;
      animation-duration: 300ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinesBoard {
  readonly cells = input.required<readonly number[]>();
  readonly colors = input.required<readonly string[]>();
  readonly side = input<number>(MINES.side);
  readonly last = input<number | null>(null);
  readonly active = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly numbers = NUMBERS;
  protected readonly hidden = MINES.hidden;
  protected readonly found = MINES.found;
  protected readonly fills = computed(() =>
    this.cells().map((value) =>
      value >= MINES.found
        ? this.colors()[value - MINES.found]!
        : `var(--muvuki-cell${value === MINES.hidden ? '-strong' : ''})`,
    ),
  );
  protected readonly rings = computed(() => {
    const cell = this.last();
    return cell === null ? [] : [{ cell, color: 'white' }];
  });
  protected readonly columns = computed(() => `repeat(${this.side()}, minmax(0, 1fr))`);

  protected rowOf(cell: number): number {
    return Math.floor(cell / this.side()) + 1;
  }
}
