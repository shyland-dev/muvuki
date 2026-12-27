import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { SunSign } from '@muvuki/shared';
import { I18n } from '../i18n/i18n';

/** Tabuleiro do Sol e Lua, na largura de quem o usa. Com `playable`, cada casa vazia de início é um botão. */
@Component({
  selector: 'mv-suns-board',
  template: `
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (cell of row; track cell.index; let x = $index) {
          <button
            type="button"
            [class.given]="cell.isGiven"
            [class.wrong]="wrong().includes(cell.index)"
            [disabled]="!playable() || cell.isGiven"
            [attr.aria-label]="i18n.text().queensCell(y + 1, x + 1)"
            [attr.data-value]="cell.value"
            (click)="pick.emit(cell.index)"
          >
            @if (cell.value === 1) {
              <svg class="piece" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 2V22M2 12H22M5 5L19 19M19 5L5 19"
                  stroke="#ffb52e"
                  stroke-width="2.6"
                  stroke-linecap="round"
                />
                <circle cx="12" cy="12" r="6.4" fill="#ffd65c" stroke="#ffb52e" stroke-width="1" />
              </svg>
            } @else if (cell.value === 2) {
              <svg class="piece" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M15 3a9.5 9.5 0 1 0 6 13.5A8 8 0 0 1 15 3z"
                  fill="#8ec9ff"
                  stroke="#4b8fd6"
                  stroke-width="1"
                  stroke-linejoin="round"
                />
              </svg>
            }
            @for (sign of cell.signs; track sign.isRight) {
              <svg
                class="sign"
                [class.right]="sign.isRight"
                [class.below]="!sign.isRight"
                viewBox="0 0 12 12"
                aria-hidden="true"
              >
                <circle cx="6" cy="6" r="6" fill="#fff" />
                <path
                  [attr.d]="sign.isEqual ? 'M3 4.4H9M3 7.6H9' : 'M3.6 3.6L8.4 8.4M8.4 3.6L3.6 8.4'"
                  stroke="#1c1220"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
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
      padding-bottom: 100%;
      padding-left: 0;
      border-top-width: 0;
      border-right-width: 0;
      border-bottom-width: 0;
      border-left-width: 0;
      background-color: #3a2c44;
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 0.6) #1c1220;
    }
    button:not(:disabled) {
      cursor: pointer;
    }
    .given {
      background-color: #5b4869;
    }
    .piece {
      position: absolute;
      top: 14%;
      left: 14%;
      width: 72%;
      height: 72%;
    }
    /* Sobre a linha entre as duas casas, por cima da vizinha e sem roubar o toque dela. */
    .sign {
      position: absolute;
      z-index: 1;
      width: 30%;
      height: 30%;
      pointer-events: none;
    }
    .right {
      top: 35%;
      left: 85%;
    }
    .below {
      top: 85%;
      left: 35%;
    }
    .wrong {
      background-color: #8a2440;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SunsBoard {
  readonly size = input.required<number>();
  readonly given = input.required<readonly number[]>();
  readonly signs = input<readonly SunSign[]>([]);
  /** Todas as casas. Vazio: só as que já vieram prontas. */
  readonly cells = input<readonly number[]>([]);
  readonly wrong = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly rows = computed(() => {
    const [size, given, cells] = [this.size(), this.given(), this.cells()];
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const index = y * size + x;
        return {
          index,
          isGiven: given[index]! > 0,
          value: (cells.length ? cells : given)[index]!,
          signs: this.signs().filter((sign) => sign.cell === index),
        };
      }),
    );
  });
}
