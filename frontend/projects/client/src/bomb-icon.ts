import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Bomba em SVG: a fonte das TVs não tem emojis. O lado é `--muvuki-bomb-size`. */
@Component({
  selector: 'mv-bomb',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="28" cy="38" r="21" fill="var(--shy-neutral-500)" />
      <circle cx="28" cy="38" r="18" fill="var(--shy-neutral-800)" />
      <path
        d="M17 33a13 13 0 0 1 8-8"
        fill="none"
        stroke="white"
        stroke-width="3"
        stroke-linecap="round"
      />
      <rect
        x="37"
        y="14"
        width="12"
        height="9"
        rx="2"
        transform="rotate(45 43 18)"
        fill="var(--shy-neutral-500)"
      />
      <path
        d="M46 16c4-6 8-4 9-9"
        fill="none"
        stroke="var(--muvuki-ink-3)"
        stroke-width="3"
        stroke-linecap="round"
      />
      <circle class="spark" cx="56" cy="7" r="5" fill="var(--muvuki-ink-0)" />
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: var(--muvuki-bomb-size);
      height: var(--muvuki-bomb-size);
      animation-name: muvuki-pulse;
      animation-duration: 700ms;
      animation-iteration-count: infinite;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BombIcon {}
