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
import { I18n } from './i18n/i18n';

/** Uma cor por número, como no jogo original. */
const NUMBERS = ['', '#8fc7ff', '#7be08a', '#ff8f8f', '#c9a6ff', '#ffb454', '#6fe3d6', '#fff', '#bbb']; // prettier-ignore

/** O campo do Campo Minado. A mina achada fica com a cor de quem a achou. */
@Component({
  selector: 'mv-mines-board',
  template: `
    @for (value of cells(); track $index) {
      <button
        type="button"
        [disabled]="!active() || value !== hidden"
        [class.closed]="value === hidden"
        [class.last]="last() === $index"
        [style.color]="value >= found ? null : numbers[value]"
        [style.background-color]="value >= found ? colors()[value - found] : null"
        [attr.aria-label]="i18n.text().minesCell(rowOf($index), ($index % side()) + 1)"
        (click)="pick.emit($index)"
      >
        @if (value >= found) {
          <svg viewBox="0 0 24 24">
            <path
              d="M12 3v18M3 12h18M5.500 5.500l13 13M18.500 5.500l-13 13"
              stroke="#1c0f24"
              stroke-width="2"
              stroke-linecap="round"
            />
            <circle cx="12" cy="12" r="6" fill="#1c0f24" />
            <circle cx="10" cy="10" r="1.800" fill="white" />
          </svg>
        } @else if (value > 0) {
          <span>{{ value }}</span>
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      width: 100%;
      row-gap: calc(var(--shy-responsive-unit) * 1);
      column-gap: calc(var(--shy-responsive-unit) * 1);
    }

    button {
      position: relative;
      min-width: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 2);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 2);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 2);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 2);
      background-color: rgba(255, 255, 255, 0.07);
      font-size: var(--muvuki-mine-font, calc(var(--shy-responsive-unit) * 10));
      font-weight: 700;
      line-height: 1;
      -webkit-tap-highlight-color: transparent;
    }

    button::before {
      display: block;
      width: 100%;
      padding-top: 100%;
      content: '';
    }

    span {
      position: absolute;
      top: 50%;
      right: 0;
      left: 0;
      transform: translateY(-50%);
    }

    .closed {
      background-color: #5a4a78;
    }

    .last {
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 1) white;
    }

    svg {
      position: absolute;
      top: 10%;
      left: 10%;
      width: 80%;
      height: 80%;
      animation-name: muvuki-pop;
      animation-duration: 300ms;
    }
  `,
  host: { '[style.grid-template-columns]': 'columns()' },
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
  protected readonly columns = computed(() => `repeat(${this.side()}, minmax(0, 1fr))`);

  protected rowOf(cell: number): number {
    return Math.floor(cell / this.side()) + 1;
  }
}
