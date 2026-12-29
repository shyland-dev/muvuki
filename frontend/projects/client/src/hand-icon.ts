import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Hand } from '@muvuki/shared';

/** Dedos de cada mão: pedra, papel e tesoura. */
const FINGERS = [
  '',
  'M21 38L16 15M29 35L28 9M38 35L40 9M46 38L52 16M20 50L8 39',
  'M26 38L17 9M38 38L47 9',
];
const LINES = ['M22 24V36M32 24V36M42 24V36M14 44H32', '', 'M20 46H34M42 40V50'];

/** Pedra, papel ou tesoura. O lado é `--muvuki-hand-size`. */
@Component({
  selector: 'mv-hand',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path
        [attr.d]="fingers()"
        fill="none"
        stroke="var(--muvuki-ink-3)"
        stroke-width="9"
        stroke-linecap="round"
      />
      <rect
        [attr.x]="hand() ? 16 : 10"
        [attr.y]="hand() ? 32 : 22"
        [attr.width]="hand() ? 34 : 44"
        [attr.height]="hand() ? 27 : 34"
        rx="11"
        fill="var(--muvuki-ink-3)"
      />
      <path
        [attr.d]="lines()"
        fill="none"
        stroke="#c98a1b"
        stroke-width="2.5"
        stroke-linecap="round"
      />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }
    svg {
      display: block;
      width: var(--muvuki-hand-size);
      height: var(--muvuki-hand-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HandIcon {
  readonly hand = input.required<Hand>();
  protected readonly fingers = computed(() => FINGERS[this.hand()]);
  protected readonly lines = computed(() => LINES[this.hand()]);
}
