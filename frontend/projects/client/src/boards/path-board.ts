import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Lado de cada casa no desenho. */
const CELL = 20;

/** Tabuleiro do Um Traço Só, na largura de quem o usa. */
@Component({
  selector: 'mv-path-board',
  template: `
    <svg [attr.viewBox]="viewBox()" aria-hidden="true">
      @for (cell of cells(); track $index) {
        <rect
          [attr.x]="cell.x"
          [attr.y]="cell.y"
          width="18.6"
          height="18.6"
          rx="3"
          [attr.fill]="cell.isDone ? '#5c1f45' : '#3a2c44'"
        />
      }
      <polyline [attr.points]="line()" stroke="#ff5fa8" stroke-width="9" />
      @for (number of dots(); track $index) {
        <circle
          [attr.cx]="number.x"
          [attr.cy]="number.y"
          r="6.6"
          [attr.fill]="number.isDone ? '#c6f731' : '#fff'"
        />
        <text [attr.x]="number.x" [attr.y]="number.y + 3" font-size="8.4" text-anchor="middle">
          {{ $index + 1 }}
        </text>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    svg {
      display: block;
      width: 100%;
    }
    polyline {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    text {
      fill: #1c1220;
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
  protected readonly cells = computed(() =>
    Array.from({ length: this.size() ** 2 }, (_, cell) => ({
      x: (cell % this.size()) * CELL + 0.7,
      y: Math.floor(cell / this.size()) * CELL + 0.7,
      isDone: this.path().includes(cell),
    })),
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
