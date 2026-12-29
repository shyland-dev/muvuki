import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { PIPE_SIDES, turnPipe, wetPipes } from '@muvuki/shared';
import { I18n } from '../i18n/i18n';
import { BOARD } from './board-styles';
import { Tiles } from './tiles';

/** Um cano do meio até as pontas abertas. As duas primeiras em um risco só: a curva sai redonda. */
const pipePath = (pipe: number, reach: number): string => {
  const ends = PIPE_SIDES.filter(({ bit }) => pipe & bit).map(
    ({ dx, dy }) => `${12 + dx * reach} ${12 + dy * reach}`,
  );
  const [first, second, ...others] = ends;
  return `M${first}L12 12${second ? `L${second}` : ''}${others.map((end) => `M12 12L${end}`).join('')}`;
};

/** Os canos, na largura de quem os usa. A água sai do meio e pinta de azul aonde chega. */
@Component({
  selector: 'mv-pipes-board',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="size()" [fills]="fills()" />
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (pipe of row; track pipe.index; let x = $index) {
          <button
            type="button"
            [class.wet]="pipe.isWet"
            [disabled]="!playable()"
            [attr.aria-label]="i18n.text().queensCell(y + 1, x + 1)"
            (click)="pick.emit(pipe.index)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path class="wall" [attr.d]="pipe.wall" />
              <path class="water" [attr.d]="pipe.water" />
              @if (pipe.isSource) {
                <circle class="source" cx="12" cy="12" r="6.500" />
                <path class="drop" d="M12 7.500q5 5.500 0 8.500q-5-3 0-8.500z" />
              } @else if (pipe.isEnd) {
                <circle class="end" cx="12" cy="12" r="5" />
              }
            </svg>
          </button>
        }
      </div>
    }
  `,
  styles: `
    ${BOARD}
    button > svg {
      overflow-x: visible;
      overflow-y: visible;
    }
    .wall,
    .water {
      fill: none;
      stroke-linejoin: round;
    }
    .wall {
      stroke: var(--muvuki-outline);
      stroke-width: 8.5;
    }
    .water {
      stroke: #a596b0;
      stroke-width: 5.5;
    }
    .end,
    .source {
      stroke: var(--muvuki-outline);
      stroke-width: 1.5;
    }
    .end {
      fill: #a596b0;
    }
    .wet .water {
      stroke: #4db8ff;
    }
    .wet .end {
      fill: #4db8ff;
    }
    .source {
      fill: #fff;
    }
    .drop {
      fill: #1f8fe0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PipesBoard {
  readonly size = input.required<number>();
  readonly pipes = input.required<readonly number[]>();
  /** Quartos de volta de cada cano. Vazio: como vieram. */
  readonly turns = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly fills = computed(() => this.pipes().map(() => 'var(--muvuki-cell)'));
  protected readonly rows = computed(() => {
    const [size, turns] = [this.size(), this.turns()];
    const pipes = this.pipes().map((pipe, cell) => turnPipe(pipe, turns[cell] ?? 0));
    const wet = wetPipes(size, pipes);
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const index = y * size + x;
        const pipe = pipes[index]!;
        return {
          index,
          wall: pipePath(pipe, 12),
          // Passa um pouco da casa, para não sobrar um risco na emenda.
          water: pipePath(pipe, 12.6),
          isWet: wet.includes(index),
          isSource: index === wet[0],
          isEnd: PIPE_SIDES.filter(({ bit }) => pipe & bit).length === 1,
        };
      }),
    );
  });
}
