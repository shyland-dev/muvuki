import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { I18n } from '../i18n/i18n';

/** Tabuleiro das Rainhas, na largura de quem o usa. Com `playable`, cada casa é um botão. */
@Component({
  selector: 'mv-queens-board',
  template: `
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (cell of row; track cell.index; let x = $index) {
          <button
            type="button"
            [class.right-edge]="cell.rightEdge"
            [class.bottom-edge]="cell.bottomEdge"
            [class.wrong]="wrong().includes(cell.index)"
            [style.background-color]="colors[cell.region]"
            [disabled]="!playable()"
            [attr.aria-label]="i18n.text().queensCell(y + 1, x + 1)"
            [attr.aria-pressed]="queens().includes(cell.index)"
            (click)="pick.emit(cell.index)"
          >
            @if (queens().includes(cell.index)) {
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"
                  fill="#1c1220"
                  stroke="#1c1220"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
              </svg>
            } @else if (marks().includes(cell.index)) {
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 8l8 8M16 8l-8 8" stroke="#1c1220" stroke-width="2" opacity="0.55" />
              </svg>
            }
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      border-top-width: calc(var(--shy-responsive-unit) * 1.5);
      border-top-style: solid;
      border-top-color: #1c1220;
      border-left-width: calc(var(--shy-responsive-unit) * 1.5);
      border-left-style: solid;
      border-left-color: #1c1220;
      background-color: #1c1220;
    }
    .row {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }
    button {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      height: 0;
      padding-top: 0;
      padding-right: 0;
      /* Casa quadrada: a porcentagem é da largura da própria casa. */
      padding-bottom: 100%;
      padding-left: 0;
      border-top-style: none;
      border-right-width: calc(var(--shy-responsive-unit) * 0.3);
      border-right-style: solid;
      border-right-color: #1c1220;
      border-bottom-width: calc(var(--shy-responsive-unit) * 0.3);
      border-bottom-style: solid;
      border-bottom-color: #1c1220;
      border-left-style: none;
      border-top-left-radius: 0;
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
      border-bottom-left-radius: 0;
    }
    button:not(:disabled) {
      cursor: pointer;
    }
    .right-edge {
      border-right-width: calc(var(--shy-responsive-unit) * 1.5);
    }
    .bottom-edge {
      border-bottom-width: calc(var(--shy-responsive-unit) * 1.5);
    }
    svg {
      position: absolute;
      top: 8%;
      left: 8%;
      width: 84%;
      height: 84%;
    }
    .wrong {
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 2) #d3123a;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QueensBoard {
  readonly size = input.required<number>();
  readonly regions = input.required<readonly number[]>();
  readonly queens = input<readonly number[]>([]);
  readonly marks = input<readonly number[]>([]);
  readonly wrong = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  /** Claras, para a rainha escura aparecer em todas. As bordas grossas separam as regiões sem depender da cor. */
  protected readonly colors = [
    '#ff9ec7',
    '#8ec9ff',
    '#b9e986',
    '#ffd65c',
    '#c9a8ff',
    '#ffb07a',
    '#7fe3d3',
    '#d9d3de',
  ];
  protected readonly rows = computed(() => {
    const [size, regions] = [this.size(), this.regions()];
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const index = y * size + x;
        const region = regions[index]!;
        return {
          index,
          region,
          rightEdge: x === size - 1 || regions[index + 1] !== region,
          bottomEdge: y === size - 1 || regions[index + size] !== region,
        };
      }),
    );
  });
}
