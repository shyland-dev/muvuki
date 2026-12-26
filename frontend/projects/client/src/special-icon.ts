import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SpecialVote } from '@muvuki/shared';

/** Dado do jogo aleatório e taça do torneio. O tamanho é `--muvuki-icon-size`. */
@Component({
  selector: 'mv-special-icon',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      @if (kind() === 'random') {
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <g class="hole">
          <circle cx="8" cy="8" r="1.8" />
          <circle cx="16" cy="8" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="8" cy="16" r="1.8" />
          <circle cx="16" cy="16" r="1.8" />
        </g>
      } @else {
        <path d="M7 3h10v7a5 5 0 0 1-10 0zM11 14h2v4h-2zM7.5 18h9v3h-9z" />
        <path class="handle" d="M7 5H3.5c0 4 1.5 6 4 6M17 5h3.5c0 4-1.5 6-4 6" />
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: var(--muvuki-icon-size);
      height: var(--muvuki-icon-size);
      fill: var(--muvuki-accent-400);
    }

    .hole {
      fill: var(--shy-neutral-950);
    }

    .handle {
      fill: none;
      stroke: var(--muvuki-accent-400);
      stroke-width: 2;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecialIcon {
  readonly kind = input.required<SpecialVote>();
}
