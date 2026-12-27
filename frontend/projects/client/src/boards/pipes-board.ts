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

/** Os canos, na largura de quem os usa. A água sai do meio e pinta de azul aonde chega. */
@Component({
  selector: 'mv-pipes-board',
  template: `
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
              <path class="wall" [attr.d]="pipe.path" />
              <path class="water" [attr.d]="pipe.path" />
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
      background-color: #2a1f33;
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 0.4) #1c1220;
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
    .wall,
    .water {
      fill: none;
      stroke-linejoin: round;
    }
    .wall {
      stroke: #0f0a14;
      stroke-width: 8.5;
    }
    .water {
      stroke: #a596b0;
      stroke-width: 5.5;
    }
    .end {
      fill: #a596b0;
      stroke: #0f0a14;
      stroke-width: 1.5;
    }
    .wet .water {
      stroke: #4db8ff;
    }
    .wet .end {
      fill: #4db8ff;
    }
    .source {
      fill: #fff;
      stroke: #0f0a14;
      stroke-width: 1.5;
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
  protected readonly rows = computed(() => {
    const [size, turns] = [this.size(), this.turns()];
    const pipes = this.pipes().map((pipe, cell) => turnPipe(pipe, turns[cell] ?? 0));
    const wet = wetPipes(size, pipes);
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const index = y * size + x;
        const open = PIPE_SIDES.filter(({ bit }) => pipes[index]! & bit);
        return {
          index,
          path: open.map(({ dx, dy }) => `M12 12L${12 + dx * 12} ${12 + dy * 12}`).join(''),
          isWet: wet.includes(index),
          isSource: index === wet[0],
          isEnd: open.length === 1,
        };
      }),
    );
  });
}
