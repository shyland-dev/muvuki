import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SNAKES } from '@muvuki/shared';

const CELL = 10;

/** A arena das Cobrinhas. De cada cobra, bastam o começo, as curvas e a cabeça. */
@Component({
  selector: 'mv-snakes-arena',
  template: `
    <svg [attr.viewBox]="'0 0 ' + width() * 10 + ' ' + height() * 10">
      <rect class="floor" [attr.width]="width() * 10" [attr.height]="height() * 10" rx="4" />
      @for (snake of drawn(); track $index) {
        <polyline [attr.points]="snake.points" [style.stroke]="snake.color" />
        <circle [attr.cx]="snake.x" [attr.cy]="snake.y" r="5.500" [style.fill]="snake.color" />
        <circle class="eye" [attr.cx]="snake.x - 2" [attr.cy]="snake.y - 1" r="1.400" />
        <circle class="eye" [attr.cx]="snake.x + 2" [attr.cy]="snake.y - 1" r="1.400" />
        @if (you() === $index) {
          <circle class="you" [attr.cx]="snake.x" [attr.cy]="snake.y" r="9" />
        }
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }

    .floor {
      fill: var(--muvuki-frame);
      stroke: var(--shy-neutral-600);
      stroke-width: 1;
    }

    polyline {
      fill: none;
      stroke-width: 7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .eye {
      fill: var(--muvuki-outline);
    }

    .you {
      fill: none;
      stroke: white;
      stroke-width: 1.5;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnakesArena {
  /** O caminho de cada cobra. Vazio: a que já saiu. */
  readonly snakes = input.required<readonly (readonly number[])[]>();
  readonly colors = input.required<readonly string[]>();
  /** A posição da sua, para achá-la na largada. */
  readonly you = input<number | null>(null);
  readonly width = input<number>(SNAKES.width);
  readonly height = input<number>(SNAKES.height);
  protected readonly drawn = computed(() => {
    const at = (cell: number) => ({
      x: ((cell % this.width()) + 0.5) * CELL,
      y: (Math.floor(cell / this.width()) + 0.5) * CELL,
    });
    return this.snakes().map((path, index) => {
      const points = path.map(at);
      return {
        points: points.map(({ x, y }) => `${x},${y}`).join(' '),
        color: path.length ? this.colors()[index] : 'transparent',
        ...(points.at(-1) ?? { x: -99, y: -99 }),
      };
    });
  });
}
