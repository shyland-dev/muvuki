import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Seta: 0 para cima, 1 direita, 2 baixo e 3 esquerda. O lado é `--muvuki-arrow-size`. */
@Component({
  selector: 'mv-arrow',
  template: `
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      [style.transform]="'rotate(' + direction() * 90 + 'deg)'"
    >
      <path d="M32 6L58 34H42V58H22V34H6z" fill="currentColor" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }
    svg {
      display: block;
      width: var(--muvuki-arrow-size);
      height: var(--muvuki-arrow-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Arrow {
  readonly direction = input.required<number>();
}
