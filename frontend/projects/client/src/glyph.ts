import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Formas bem diferentes, fáceis de descrever em voz alta. */
export const GLYPH_SHAPES = [
  'M32 6a26 26 0 1 0 .1 0z',
  'M8 8h48v48H8z',
  'M32 6l28 50H4z',
  'M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z',
  'M32 58L8 34C-4 20 14 2 32 18 50 2 68 20 56 34z',
  'M42 6a27 27 0 1 0 16 42A24 24 0 0 1 42 6z',
  'M24 6h16v18h18v16H40v18H24V40H6V24h18z',
  'M38 4L12 36h16l-6 24 30-34H34z',
];

/** Símbolo do Desarme a Bomba. O lado é `--muvuki-glyph-size`. */
@Component({
  selector: 'mv-glyph',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path [attr.d]="shape()" fill="currentColor" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }

    svg {
      display: block;
      width: var(--muvuki-glyph-size);
      height: var(--muvuki-glyph-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Glyph {
  readonly symbol = input.required<number>();
  protected readonly shape = computed(() => GLYPH_SHAPES[this.symbol()]);
}
