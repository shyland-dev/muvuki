import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import type { DominoTile } from '@muvuki/shared';

/** Casas acesas de cada número, numa grade de 3 por 3. */
const PIPS = ['', '4', '08', '048', '0268', '02468', '023568', '0234568', '01235678', '012345678'];

/** Peça de dominó, deitada ou em pé. O lado menor é `--muvuki-domino-size`. */
@Component({
  selector: 'mv-domino',
  template: `
    <svg
      [attr.viewBox]="vertical() ? '0 0 50 100' : '0 0 100 50'"
      [class.vertical]="vertical()"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        [attr.width]="vertical() ? 48 : 98"
        [attr.height]="vertical() ? 98 : 48"
        rx="8"
        fill="#fff6e3"
        stroke="var(--muvuki-paper-edge)"
        stroke-width="2"
      />
      <path [attr.d]="vertical() ? 'M8 50H42' : 'M50 8V42'" stroke="#b7a686" stroke-width="2.5" />
      @for (dot of dots(); track $index) {
        <circle [attr.cx]="dot.x" [attr.cy]="dot.y" r="4.8" fill="var(--muvuki-outline)" />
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
      width: calc(var(--muvuki-domino-size) * 2);
      height: var(--muvuki-domino-size);
    }
    .vertical {
      width: var(--muvuki-domino-size);
      height: calc(var(--muvuki-domino-size) * 2);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Domino {
  readonly tile = input.required<DominoTile>();
  readonly vertical = input(false, { transform: booleanAttribute });
  protected readonly dots = computed(() => {
    const { a, b } = this.tile();
    return [a, b].flatMap((value, half) =>
      [...PIPS[value]!].map((pip) => {
        const x = 11 + (Number(pip) % 3) * 14;
        const y = 11 + Math.floor(Number(pip) / 3) * 14;
        return this.vertical() ? { x, y: y + half * 50 } : { x: x + half * 50, y };
      }),
    );
  });
}
