import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
} from '@angular/core';
import { BINGO } from '@muvuki/shared';

export const BINGO_COLORS = ['var(--muvuki-ink-0)', '#ff9f1c', '#2fae5f', '#3b82f6', '#a855f7'];

/** Uma cartela de bingo, na largura de quem a usa. */
@Component({
  selector: 'mv-bingo-card',
  template: `
    <svg viewBox="0 0 100 114" aria-hidden="true">
      <rect width="100" height="114" rx="6" fill="#fff6e3" />
      @for (letter of letters; track letter) {
        <text
          [attr.x]="$index * 19 + 12"
          y="14"
          text-anchor="middle"
          font-size="14"
          font-weight="700"
          [attr.fill]="colors[$index]"
        >
          {{ letter }}
        </text>
      }
      @for (cell of cells(); track $index) {
        <rect
          [attr.x]="cell.x"
          [attr.y]="cell.y"
          width="18"
          height="18"
          rx="3"
          [attr.fill]="cell.isLine ? 'var(--muvuki-ink-3)' : '#ffffff'"
          stroke="#d8c39a"
          stroke-width="0.6"
        />
        @if (cell.isMarked) {
          <circle
            [attr.cx]="cell.x + 9"
            [attr.cy]="cell.y + 9"
            r="8"
            [attr.fill]="cell.color"
            fill-opacity="0.55"
          />
        }
        @if (cell.number) {
          <text
            [attr.x]="cell.x + 9"
            [attr.y]="cell.y + 12.5"
            text-anchor="middle"
            font-size="10"
            font-weight="700"
            fill="var(--muvuki-outline)"
          >
            {{ cell.number }}
          </text>
        } @else {
          <path
            [attr.transform]="'translate(' + (cell.x + 9) + ' ' + (cell.y + 9) + ')'"
            d="M0 -5.500L1.600 -1.800L5.500 -1.700L2.500 0.900L3.500 4.800L0 2.600L-3.500 4.800L-2.500 0.900L-5.500 -1.700L-1.600 -1.800Z"
            fill="var(--muvuki-outline)"
          />
        }
      }
    </svg>
    @if (playable()) {
      <div class="cells">
        @for (cell of cells(); track $index) {
          <button
            type="button"
            [attr.aria-label]="cell.number || '★'"
            [attr.aria-pressed]="cell.isMarked"
            [disabled]="cell.isMarked"
            (click)="pick.emit($index)"
          ></button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
    }
    svg {
      display: block;
      width: 100%;
    }
    .cells {
      display: grid;
      position: absolute;
      top: 15.8%;
      right: 2.5%;
      bottom: 0.9%;
      left: 2.5%;
      grid-template-columns: repeat(5, 1fr);
      grid-template-rows: repeat(5, 1fr);
    }
    button {
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      color: inherit;
      cursor: pointer;
    }
    button:active {
      background-color: rgba(28, 18, 32, 0.15);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BingoCard {
  readonly card = input.required<readonly number[]>();
  readonly marks = input<readonly number[]>([]);
  readonly line = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly letters = 'BINGO'.split('');
  protected readonly colors = BINGO_COLORS;
  protected readonly cells = computed(() =>
    this.card().map((number, index) => {
      const column = index % BINGO.side;
      return {
        number,
        x: column * 19 + 3,
        y: Math.floor(index / BINGO.side) * 19 + 18,
        color: BINGO_COLORS[column]!,
        isMarked: this.marks().includes(index),
        isLine: this.line().includes(index),
      };
    }),
  );
}
