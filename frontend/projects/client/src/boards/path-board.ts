import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BOARD } from './board-styles';
import { Tiles } from './tiles';

/** Lado de cada casa no desenho. */
const CELL = 20;

/** Tabuleiro do Um Traço Só, na largura de quem o usa. */
@Component({
  selector: 'mv-path-board',
  imports: [Tiles],
  template: `
    <mv-tiles [columns]="size()" [fills]="fills()" />
    <svg [attr.viewBox]="viewBox()" aria-hidden="true">
      <polyline [attr.points]="line()" stroke="var(--shy-primary-400)" stroke-width="9" />
      @for (number of dots(); track $index) {
        <circle
          [attr.cx]="number.x"
          [attr.cy]="number.y"
          r="6.6"
          [attr.fill]="number.isDone ? 'var(--muvuki-accent-400)' : '#fff'"
        />
        <text [attr.x]="number.x" [attr.y]="number.y + 3" font-size="8.4" text-anchor="middle">
          {{ $index + 1 }}
        </text>
      }
    </svg>
  `,
  styles: `
    ${BOARD}
    svg {
      display: block;
      position: relative;
      width: 100%;
    }
    polyline {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    text {
      fill: var(--muvuki-outline);
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PathBoard {
  readonly size = input.required<number>();
  /** A casa de cada número, em ordem. */
  readonly numbers = input.required<readonly number[]>();
  /** As casas do traço, em ordem. */
  readonly path = input<readonly number[]>([]);
  protected readonly viewBox = computed(() => `0 0 ${this.size() * CELL} ${this.size() * CELL}`);
  protected readonly fills = computed(() =>
    Array.from({ length: this.size() ** 2 }, (_, cell) =>
      this.path().includes(cell) ? 'var(--shy-primary-900)' : 'var(--muvuki-cell)',
    ),
  );
  protected readonly line = computed(() => {
    const points = this.path().map((cell) => this.centerOf(cell));
    // Um ponto sozinho não aparece.
    return (points.length === 1 ? [...points, ...points] : points)
      .map(({ x, y }) => `${x},${y}`)
      .join(' ');
  });
  protected readonly dots = computed(() =>
    this.numbers().map((cell) => ({ ...this.centerOf(cell), isDone: this.path().includes(cell) })),
  );

  private centerOf(cell: number): { x: number; y: number } {
    return {
      x: (cell % this.size()) * CELL + CELL / 2,
      y: Math.floor(cell / this.size()) * CELL + CELL / 2,
    };
  }
}
