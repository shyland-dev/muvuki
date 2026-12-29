import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { RaceCell } from '@muvuki/shared';
import { Glyph } from './glyph';

/** O que há numa casa da Corrida Maluca. A altura é `--muvuki-mark-size`. */
@Component({
  selector: 'mv-race-mark',
  imports: [Glyph],
  template: `
    @switch (kind()) {
      @case ('boost') {
        <strong class="boost">+2</strong>
      }
      @case ('trap') {
        <strong class="trap">-2</strong>
      }
      @case ('star') {
        <mv-glyph [symbol]="3" />
      }
      @case ('swap') {
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 8H18M14 3L19 8L14 13M20 16H6M10 11L5 16L10 21"
            fill="none"
            stroke="var(--muvuki-ink-1)"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      --muvuki-glyph-size: var(--muvuki-mark-size);
      display: inline-block;
      font-size: var(--muvuki-mark-size);
      line-height: 1;
      vertical-align: middle;
    }
    svg {
      display: block;
      width: var(--muvuki-mark-size);
      height: var(--muvuki-mark-size);
    }
    .boost {
      color: var(--muvuki-ink-text-2);
    }
    .trap {
      color: var(--muvuki-ink-text-0);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RaceMark {
  readonly kind = input.required<RaceCell>();
}
