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
import { BOARD } from './board-styles';
import { Tiles } from './tiles';

/** Tabuleiro do Sudoku, na largura de quem o usa: seis colunas ou, no guia, um bloco só. */
@Component({
  selector: 'mv-sudoku-board',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="columns()" [fills]="fills()" [block]="[3, 2]" [rings]="rings()" />
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (cell of row; track cell.index; let x = $index) {
          <button
            type="button"
            [class.wrong]="wrong().includes(cell.index)"
            [class.given]="cell.isGiven"
            [class.same]="cell.isSame"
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
    ${BOARD}
    button {
      color: #fff;
    }
    text {
      fill: currentColor;
      font-weight: 600;
    }
    .given {
      color: #e9dcf2;
    }
    .same {
      color: var(--muvuki-accent-400);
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
  protected readonly fills = computed(() =>
    this.given().map((digit, cell) =>
      this.wrong().includes(cell)
        ? 'var(--muvuki-cell-wrong)'
        : `var(--muvuki-cell${digit ? '-strong' : ''})`,
    ),
  );
  protected readonly rings = computed(() => {
    const cell = this.selected();
    return cell === null ? [] : [{ cell, color: 'var(--muvuki-accent-400)' }];
  });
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
