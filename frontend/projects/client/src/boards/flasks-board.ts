import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FLASK_LEVELS, isFlaskDone } from '@muvuki/shared';
import { I18n } from '../i18n/i18n';
import { CODE_COLORS } from './code-row';
import { GLYPH_SHAPES } from '../glyph';

/** Os frascos com os líquidos, na largura de quem o usa. Cor e forma juntas, como na Senha. */
@Component({
  selector: 'mv-flasks-board',
  template: `
    @for (row of rows(); track $index) {
      <div class="row" [style.width.%]="row.length * 25">
        @for (flask of row; track flask.index) {
          <button
            type="button"
            [class.selected]="flask.index === selected()"
            [disabled]="!playable()"
            [attr.aria-label]="flask.label"
            [attr.aria-pressed]="flask.index === selected()"
            (click)="pick.emit(flask.index)"
          >
            <svg viewBox="0 0 32 58" aria-hidden="true">
              <path class="inside" d="M6 6h20v38a10 10 0 0 1-20 0z" />
              @for (color of flask.liquids; track $index) {
                <path
                  [attr.d]="
                    $index
                      ? 'M6 ' + (43 - $index * 11) + 'h20v11.300h-20z'
                      : 'M6 43h20v1a10 10 0 0 1-20 0z'
                  "
                  [attr.fill]="colors[color - 1]"
                />
                <path
                  class="mark"
                  [attr.d]="shapes[color - 1]"
                  [attr.transform]="'translate(13 ' + (45.3 - $index * 11) + ') scale(0.094)'"
                />
              }
              <path class="glass" d="M4 5h24M6 6v38a10 10 0 0 0 20 0V6" />
              @if (flask.isDone) {
                <rect class="cap" x="8" y="0.500" width="16" height="7" rx="2.500" />
              }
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
      margin-right: auto;
      margin-left: auto;
    }
    button {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      height: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 190%;
      padding-left: 0;
      border-top-width: 0;
      border-right-width: 0;
      border-bottom-width: 0;
      border-left-width: 0;
      background-color: transparent;
      touch-action: manipulation;
    }
    button:not(:disabled) {
      cursor: pointer;
    }
    svg {
      position: absolute;
      top: 3%;
      left: 0;
      width: 100%;
      height: 94%;
      transition-property: transform;
      transition-duration: 140ms;
    }
    .selected svg {
      transform: translateY(-5%) rotate(8deg);
    }
    .inside {
      fill: var(--muvuki-outline);
    }
    .mark {
      fill: var(--muvuki-outline);
      opacity: 0.55;
    }
    .glass {
      fill: none;
      stroke: #cdbfd8;
      stroke-width: 2;
      stroke-linecap: round;
    }
    .selected .glass {
      stroke: var(--muvuki-accent-400);
    }
    .cap {
      fill: var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlasksBoard {
  readonly cells = input.required<readonly number[]>();
  /** O frasco que vai despejar. */
  readonly selected = input<number | null>(null);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  private readonly i18n = inject(I18n);
  protected readonly colors = CODE_COLORS;
  protected readonly shapes = GLYPH_SHAPES;
  private readonly flasks = computed(() => {
    const [t, cells] = [this.i18n.text(), this.cells()];
    return Array.from({ length: cells.length / FLASK_LEVELS }, (_, index) => {
      const levels = cells.slice(index * FLASK_LEVELS, (index + 1) * FLASK_LEVELS);
      const liquids = levels.filter(Boolean);
      const names = liquids.map((color) => t.codeSymbols[color - 1]!);
      return {
        index,
        liquids,
        isDone: isFlaskDone(levels),
        label: t.flaskLabel(index + 1, names),
      };
    });
  });
  /** Até quatro frascos em uma linha; acima disso, em duas. Cada um ocupa um quarto da largura. */
  protected readonly rows = computed(() => {
    const flasks = this.flasks();
    const columns = flasks.length > 4 ? Math.ceil(flasks.length / 2) : flasks.length;
    return [flasks.slice(0, columns), flasks.slice(columns)].filter((row) => row.length);
  });
}
