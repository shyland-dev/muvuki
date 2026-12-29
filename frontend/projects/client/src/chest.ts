import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/** Baú do tesouro. O lado é `--muvuki-chest-size`. */
@Component({
  selector: 'mv-chest',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      @if (open()) {
        <path d="M8 26L14 6H50L56 26z" fill="#8a4b1f" />
        <path d="M12 30L18 18L26 26L32 14L39 26L46 18L52 30z" fill="var(--muvuki-ink-3)" />
      } @else {
        <path d="M6 30C6 14 14 10 22 10H42C50 10 58 14 58 30z" fill="#a85f2a" />
      }
      <rect x="6" y="29" width="52" height="27" rx="4" fill="#8a4b1f" />
      <path d="M6 32H58M16 29V56M48 29V56" stroke="var(--muvuki-ink-3)" stroke-width="4" />
      <rect x="26" y="26" width="12" height="15" rx="3" fill="var(--muvuki-ink-3)" />
      <circle cx="32" cy="33" r="2.5" fill="#5b3044" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }
    svg {
      display: block;
      width: var(--muvuki-chest-size);
      height: var(--muvuki-chest-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chest {
  readonly open = input(false, { transform: booleanAttribute });
}
