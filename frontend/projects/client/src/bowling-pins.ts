import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BOWLING_PINS } from '@muvuki/shared';

/** Os dez pinos vistos de cima, com os caídos apagados. */
@Component({
  selector: 'mv-bowling-pins',
  template: `
    <svg viewBox="-24 -37 48 43" aria-hidden="true">
      @for (pin of pins; track $index) {
        <circle
          [attr.cx]="pin[0]"
          [attr.cy]="-pin[1]"
          r="4.4"
          [attr.fill]="fallen().includes($index) ? 'var(--muvuki-cell)' : '#ffffff'"
        />
        @if (!fallen().includes($index)) {
          <circle [attr.cx]="pin[0]" [attr.cy]="-pin[1]" r="2" fill="var(--muvuki-danger)" />
        } @else {
          <circle class="fallen" [attr.cx]="pin[0]" [attr.cy]="-pin[1]" r="4.4" fill="#ffffff" />
        }
      }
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
export class BowlingPins {
  readonly fallen = input.required<readonly number[]>();
  protected readonly pins = BOWLING_PINS;
}
