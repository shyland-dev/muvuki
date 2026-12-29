import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DART_RINGS, DART_SECTORS } from '@muvuki/shared';

/** O pedaço de um setor entre dois raios. */
function wedge(index: number, inner: number, outer: number): string {
  const at = (side: number, radius: number) => {
    const angle = ((index + side / 2) * Math.PI) / 10;
    return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
  };
  return `M${at(-1, inner)}L${at(-1, outer)}A${outer} ${outer} 0 0 1 ${at(1, outer)}L${at(1, inner)}A${inner} ${inner} 0 0 0 ${at(-1, inner)}Z`;
}

const { center, triple, double } = DART_RINGS;
const WEDGES = DART_SECTORS.flatMap((_, index) => {
  const [plain, special] =
    index % 2 ? ['#f3e3c0', '#1f8a4c'] : ['var(--muvuki-outline)', 'var(--muvuki-danger)'];
  return [
    { path: wedge(index, center, double[0]), fill: plain! },
    { path: wedge(index, triple[0], triple[1]), fill: special! },
    { path: wedge(index, double[0], double[1]), fill: special! },
  ];
});
const NUMBERS = DART_SECTORS.map((number, index) => {
  const angle = (index * Math.PI) / 10;
  return { number, x: Math.sin(angle) * 110, y: -Math.cos(angle) * 110 + 5 };
});

export interface BoardDart {
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

/** O alvo dos Dardos, na largura de quem o usa, com os dardos cravados e a mira. */
@Component({
  selector: 'mv-dartboard',
  template: `
    <svg viewBox="-122 -122 244 244" aria-hidden="true">
      <circle r="120" fill="var(--muvuki-frame)" />
      @for (wedge of wedges; track $index) {
        <path [attr.d]="wedge.path" [attr.fill]="wedge.fill" stroke="#8d8494" stroke-width="0.7" />
      }
      <circle [attr.r]="rings.center" fill="#1f8a4c" stroke="#8d8494" stroke-width="0.7" />
      <circle [attr.r]="rings.bull" fill="var(--muvuki-danger)" />
      @for (item of numbers; track item.number) {
        <text
          [attr.x]="item.x"
          [attr.y]="item.y"
          text-anchor="middle"
          font-size="14"
          font-weight="700"
          fill="#ffffff"
        >
          {{ item.number }}
        </text>
      }
      @for (dart of darts(); track $index) {
        <g [attr.transform]="'translate(' + dart.x + ' ' + dart.y + ')'">
          <g class="dart">
            <path d="M0 0L9 -9" stroke="#e8e4ec" stroke-width="2.5" stroke-linecap="round" />
            <path
              d="M7 -7L14 -21L17 -17L21 -14Z"
              [attr.fill]="dart.color"
              stroke="var(--muvuki-outline)"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
            <circle
              r="2.6"
              [attr.fill]="dart.color"
              stroke="var(--muvuki-outline)"
              stroke-width="1.5"
            />
          </g>
        </g>
      }
    </svg>
    <!-- Em um desenho só dela: o alvo inteiro não é refeito a cada quadro. -->
    @if (aim(); as aim) {
      <svg class="aim" viewBox="-122 -122 244 244" aria-hidden="true">
        <path
          [attr.d]="'M' + aim.x + ' -120V120'"
          stroke="var(--muvuki-accent-400)"
          stroke-width="3"
          [attr.stroke-opacity]="aim.y === null ? 1 : 0.5"
        />
        @if (aim.y !== null) {
          <path
            [attr.d]="'M-120 ' + aim.y + 'H120'"
            stroke="var(--muvuki-accent-400)"
            stroke-width="3"
          />
          <circle
            [attr.cx]="aim.x"
            [attr.cy]="aim.y"
            r="8"
            fill="none"
            stroke="#ffffff"
            stroke-width="3"
          />
        }
      </svg>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
      user-select: none;
      -webkit-user-select: none;
    }
    svg {
      display: block;
      width: 100%;
      overflow-x: visible;
      overflow-y: visible;
    }
    .aim {
      position: absolute;
      top: 0;
      left: 0;
      will-change: transform;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dartboard {
  readonly darts = input<readonly BoardDart[]>([]);
  /** Primeiro só o lado; com ele travado, a altura também. */
  readonly aim = input<{ readonly x: number; readonly y: number | null } | null>(null);
  protected readonly wedges = WEDGES;
  protected readonly numbers = NUMBERS;
  protected readonly rings = DART_RINGS;
}
