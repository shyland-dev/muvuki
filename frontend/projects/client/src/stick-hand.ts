import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HandIcon } from './hand-icon';

/** A mão da Porrinha: fechada enquanto é segredo ou aberta, com os palitos. O lado é `--muvuki-hand-size`. */
@Component({
  selector: 'mv-stick-hand',
  imports: [HandIcon],
  template: `
    @if (count() === null) {
      <mv-hand [hand]="0" />
    } @else {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" rx="16" fill="var(--muvuki-ink-3)" />
        @if (!count()) {
          <path
            d="M22 22L42 42M42 22L22 42"
            stroke="#c98a1b"
            stroke-width="5"
            stroke-linecap="round"
          />
        }
        @for (x of sticks(); track x) {
          <path
            [attr.d]="'M' + x + ' 20V51'"
            stroke="#8a5a2b"
            stroke-width="5"
            stroke-linecap="round"
          />
          <circle [attr.cx]="x" cy="16" r="5" fill="#e0355b" />
        }
      </svg>
    }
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
export class StickHand {
  readonly count = input.required<number | null>();
  protected readonly sticks = computed(() => {
    const count = this.count() ?? 0;
    return Array.from({ length: count }, (_, index) => 32 + (index - (count - 1) / 2) * 14);
  });
}
