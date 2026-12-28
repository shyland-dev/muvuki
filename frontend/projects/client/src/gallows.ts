import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A forca, com um pedaço do boneco por erro. */
@Component({
  selector: 'mv-gallows',
  template: `
    <svg viewBox="0 0 60 64" aria-hidden="true">
      <path
        d="M6 60H40M14 60V6H38V12M14 18L25 6"
        fill="none"
        stroke="#b98a4e"
        stroke-width="4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <g
        fill="none"
        [attr.stroke]="color()"
        stroke-width="4"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        @if (misses() > 0) {
          <circle cx="38" cy="19" r="6" />
        }
        @if (misses() > 1) {
          <path d="M38 26V41" />
        }
        @if (misses() > 2) {
          <path d="M38 30L29 36" />
        }
        @if (misses() > 3) {
          <path d="M38 30L47 36" />
        }
        @if (misses() > 4) {
          <path d="M38 41L31 51" />
        }
        @if (misses() > 5) {
          <path d="M38 41L45 51" />
        }
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    svg {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Gallows {
  readonly misses = input.required<number>();
  readonly color = input('#ffffff');
}
