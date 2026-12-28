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

/** Tabuleiro do Sudoku, na largura de quem o usa: seis colunas ou, no guia, um bloco só. */
@Component({
  selector: 'mv-sudoku-board',
  template: `
    @for (row of rows(); track $index; let y = $index) {
      <div class="row" [class.edge]="y % 2 === 0">
        @for (cell of row; track cell.index; let x = $index) {
          <button
            type="button"
            [class.edge]="x % 3 === 0"
            [class.given]="cell.isGiven"
            [class.same]="cell.isSame"
            [class.selected]="selected() === cell.index"
            [class.wrong]="wrong().includes(cell.index)"
            [disabled]="!playable() || cell.isGiven"
            [attr.aria-label]="i18n.text().queensCell(y + 1, x + 1) + ' ' + (cell.value || '')"
            (click)="pick.emit(cell.index)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <text x="12" y="17.5" text-anchor="middle" font-size="16">
                {{ cell.value || '' }}
              </text>
            </svg>
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    .row {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }
    .row.edge {
      margin-top: 1.5%;
    }
    button {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      height: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 100%;
      padding-left: 0;
      border-top-width: 0;
      border-right-width: 0;
      border-bottom-width: 0;
      border-left-width: 0;
      background-color: #3a2c44;
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 0.6) #1c1220;
      color: #fff;
    }
    button.edge {
      border-left-color: transparent;
      border-left-style: solid;
      border-left-width: calc(var(--shy-responsive-unit) * 2);
      background-clip: padding-box;
    }
    button:not(:disabled) {
      cursor: pointer;
    }
    svg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
    }
    text {
      fill: currentColor;
      font-weight: 600;
    }
    .given {
      background-color: #5b4869;
      color: #e9dcf2;
    }
    .same {
      color: var(--muvuki-accent-400);
    }
    .wrong {
      background-color: #8a2440;
    }
    .selected {
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 1.6) var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SudokuBoard {
  readonly columns = input.required<number>();
  readonly given = input.required<readonly number[]>();
  /** Todas as casas. Vazio: só as que já vieram prontas. */
  readonly cells = input<readonly number[]>([]);
  readonly wrong = input<readonly number[]>([]);
  readonly selected = input<number | null>(null);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly rows = computed(() => {
    const [columns, given, cells] = [this.columns(), this.given(), this.cells()];
    const values = cells.length ? cells : given;
    const chosen = values[this.selected() ?? -1];
    return Array.from({ length: given.length / columns }, (_, y) =>
      Array.from({ length: columns }, (_, x) => {
        const index = y * columns + x;
        const value = values[index]!;
        return { index, value, isGiven: given[index]! > 0, isSame: !!value && value === chosen };
      }),
    );
  });
}
