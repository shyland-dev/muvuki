import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Terreno da Caça ao Tesouro: praia, floresta, montanha ou lago. O lado é `--muvuki-cell-size`. */
@Component({
  selector: 'mv-terrain',
  template: `
    <svg viewBox="0 0 40 40" aria-hidden="true">
      @switch (terrain()) {
        @case (0) {
          <rect x="1.4" y="1.4" width="37.2" height="37.2" rx="6" fill="#efd28a" />
          <path d="M8 12h2M26 8h2M18 22h2M30 26h2M9 31h2" stroke="#b9934a" stroke-width="3" />
        }
        @case (1) {
          <rect x="1.4" y="1.4" width="37.2" height="37.2" rx="6" fill="#3f9b57" />
          <path d="M13 7L21 24H5zM28 14L36 32H20z" fill="#1d5f34" />
        }
        @case (2) {
          <rect x="1.4" y="1.4" width="37.2" height="37.2" rx="6" fill="#9d93b3" />
          <path d="M17 8L32 33H3z" fill="#5d5478" />
          <path d="M17 8L22 16L17 19L12 16z" fill="white" />
        }
        @default {
          <rect x="1.4" y="1.4" width="37.2" height="37.2" rx="6" fill="#2f7fd1" />
          <path
            d="M6 14q5-5 10 0t10 0t8 0M6 27q5-5 10 0t10 0t8 0"
            fill="none"
            stroke="#a9d6ff"
            stroke-width="3"
          />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }
    svg {
      display: block;
      width: var(--muvuki-cell-size);
      height: var(--muvuki-cell-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerrainIcon {
  readonly terrain = input.required<number>();
}
