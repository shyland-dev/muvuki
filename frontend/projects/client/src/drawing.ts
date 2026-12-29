import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DRAW_COLORS, PAPER, type Stroke } from '@muvuki/shared';

/** Espessuras no papel. A borracha usa as mesmas, dobradas. */
const WIDTHS = [9, 26] as const;
const ERASER = DRAW_COLORS.length - 1;

/** Começa um traço ou continua o último. */
export function addStroke(
  strokes: readonly Stroke[],
  { isNew, stroke }: { readonly isNew: boolean; readonly stroke: Stroke },
): readonly Stroke[] {
  const last = strokes[strokes.length - 1];
  if (isNew || !last) return [...strokes, stroke];
  return [...strokes.slice(0, -1), { ...last, points: [...last.points, ...stroke.points] }];
}

/** O papel com o desenho. Ocupa a largura do elemento. */
@Component({
  selector: 'mv-drawing',
  template: `
    <svg [attr.viewBox]="viewBox" aria-hidden="true">
      @for (stroke of strokes(); track $index) {
        <polyline
          [attr.points]="pointsOf(stroke)"
          [attr.stroke]="colors[stroke.color]"
          [attr.stroke-width]="widthOf(stroke)"
        />
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: 100%;
      height: 100%;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      background-color: white;
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 0.7) var(--muvuki-paper-edge);
      overflow-x: hidden;
      overflow-y: hidden;
    }

    polyline {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Drawing {
  readonly strokes = input.required<readonly Stroke[]>();
  protected readonly viewBox = `0 0 ${PAPER.width} ${PAPER.height}`;
  protected readonly colors = DRAW_COLORS;

  protected widthOf({ wide, color }: Stroke): number {
    return WIDTHS[wide ? 1 : 0] * (color === ERASER ? 2 : 1);
  }

  /** Um ponto sozinho não aparece: vira um traço de tamanho zero. */
  protected pointsOf({ points }: Stroke): string {
    return (points.length === 2 ? [...points, ...points] : points).join(' ');
  }
}
