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

/** Tabuleiro das Rainhas, na largura de quem o usa. Com `playable`, cada casa é um botão. */
@Component({
  selector: 'mv-queens-board',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="size()" [fills]="fills()" [regions]="regions()" [rings]="rings()" />
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (cell of row; track cell; let x = $index) {
          <button
            type="button"
            [class.wrong]="wrong().includes(cell)"
            [disabled]="!playable()"
            [attr.aria-label]="i18n.text().queensCell(y + 1, x + 1)"
            [attr.aria-pressed]="queens().includes(cell)"
            (click)="pick.emit(cell)"
          >
            @if (queens().includes(cell)) {
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"
                  fill="var(--muvuki-outline)"
                  stroke="var(--muvuki-outline)"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
              </svg>
            } @else if (marks().includes(cell)) {
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M8 8l8 8M16 8l-8 8"
                  stroke="var(--muvuki-outline)"
                  stroke-width="2"
                  opacity="0.55"
                />
              </svg>
            }
          </button>
        }
      </div>
    }
  `,
  styles: `
    ${BOARD}
    button > svg {
      top: 12%;
      left: 12%;
      width: 76%;
      height: 76%;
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
  /** Claras, para a rainha escura aparecer em todas. O vão escuro só entre regiões as separa sem depender da cor. */
  private readonly colors = [
    '#ff9ec7',
    '#8ec9ff',
    '#b9e986',
    'var(--muvuki-ink-3)',
    '#c9a8ff',
    '#ffb07a',
    '#7fe3d3',
    '#d9d3de',
  ];
  protected readonly fills = computed(() => this.regions().map((region) => this.colors[region]!));
  protected readonly rings = computed(() =>
    this.wrong().map((cell) => ({ cell, color: 'var(--muvuki-danger)' })),
  );
  protected readonly rows = computed(() =>
    Array.from({ length: this.size() }, (_, y) =>
      Array.from({ length: this.size() }, (_, x) => y * this.size() + x),
    ),
  );
}
