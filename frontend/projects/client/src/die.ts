import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Pontos de cada número, numa grade de 3 por 3. */
const PIPS = ['', '4', '08', '048', '0268', '02468', '023568'];

/** Um dado. Zero: escondido. O lado é `--muvuki-die-size`. */
@Component({
  selector: 'mv-die',
  template: `
    <svg
      viewBox="0 0 50 50"
      [class.lit]="tone() === 'lit'"
      [class.dim]="tone() === 'dim'"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="46"
        height="46"
        rx="8"
        [attr.fill]="value() ? '#fff6e3' : '#5b4675'"
        stroke="var(--muvuki-paper-edge)"
        stroke-width="2"
      />
      @if (tone() === 'lit') {
        <rect
          x="4"
          y="4"
          width="42"
          height="42"
          rx="6"
          fill="none"
          stroke="var(--muvuki-accent-400)"
          stroke-width="4"
        />
        <rect
          x="6.5"
          y="6.5"
          width="37"
          height="37"
          rx="3.5"
          fill="none"
          stroke="var(--muvuki-outline)"
          stroke-width="1"
        />
      }
      @for (dot of dots(); track $index) {
        <circle
          [attr.cx]="dot.x"
          [attr.cy]="dot.y"
          [attr.r]="value() === 1 ? 7 : 4.5"
          fill="var(--muvuki-outline)"
        />
      }
      @if (!value()) {
        <path
          d="M18 19A7 7 0 1 1 25 27V30M25 36V37"
          fill="none"
          stroke="#cdbbe0"
          stroke-width="4.500"
          stroke-linecap="round"
        />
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
      width: var(--muvuki-die-size);
      height: var(--muvuki-die-size);
    }
    .dim {
      opacity: 0.4;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Die {
  readonly value = input.required<number>();
  readonly tone = input<'plain' | 'lit' | 'dim'>('plain');
  protected readonly dots = computed(() =>
    [...PIPS[this.value()]!].map((pip) => ({
      x: 14 + (Number(pip) % 3) * 11,
      y: 14 + Math.floor(Number(pip) / 3) * 11,
    })),
  );
}
