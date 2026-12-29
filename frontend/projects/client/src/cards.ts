import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { ColorCard, SuitCard } from '@muvuki/shared';
import { I18n } from './i18n/i18n';

// Tudo em SVG: a fonte das TVs pode não ter os naipes nem as setas.
/** Espadas, copas, paus e ouros. */
const SUITS = [
  'M12 2C12 2 3 9 3 14A4.5 4.5 0 0 0 11 16.5L9 22H15L13 16.5A4.5 4.5 0 0 0 21 14C21 9 12 2 12 2Z',
  'M12 21C5 15 2 11 2 7.5A5 5 0 0 1 12 6A5 5 0 0 1 22 7.5C22 11 19 15 12 21Z',
  'M12 2A4.7 4.7 0 0 0 8 9.2A4.7 4.7 0 1 0 11 16.5L9 22H15L13 16.5A4.7 4.7 0 1 0 16 9.2A4.7 4.7 0 0 0 12 2Z',
  'M12 2L20 12L12 22L4 12Z',
];

const RANKS: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
/** Pontos com meio, como 7½. Nulo: escondido. */
export const halfText = (total: number | null) =>
  total === null ? '?' : total % 1 ? `${Math.floor(total) || ''}½` : String(total);
export const rankName = (rank: number) => RANKS[rank] ?? String(rank);

/** Uma forma por cor, para quem não distingue as cores. */
const SHAPES = [
  'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2Z',
  'M3 3H21V21H3Z',
  'M12 2L22 21H2Z',
  'M12 1L15.2 8.3L23 9L17 14.2L18.9 22L12 17.8L5.1 22L7 14.2L1 9L8.8 8.3Z',
];

const SYMBOLS: Partial<Record<ColorCard['value'], string>> = {
  skip: 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM12 5A7 7 0 0 1 16.2 6.4L6.4 16.2A7 7 0 0 1 12 5ZM12 19A7 7 0 0 1 7.8 17.6L17.6 7.8A7 7 0 0 1 12 19Z',
  reverse: 'M8 2L2 9H6V17H10V9H14ZM16 22L22 15H18V7H14V15H10Z',
};

const CARD = `
  .card {
    display: inline-grid;
    align-content: center;
    justify-items: center;
    row-gap: calc(var(--muvuki-card-width) * 0.06);
    box-sizing: border-box;
    width: var(--muvuki-card-width);
    height: calc(var(--muvuki-card-width) * 1.4);
    border-top-left-radius: calc(var(--muvuki-card-width) * 0.12);
    border-top-right-radius: calc(var(--muvuki-card-width) * 0.12);
    border-bottom-right-radius: calc(var(--muvuki-card-width) * 0.12);
    border-bottom-left-radius: calc(var(--muvuki-card-width) * 0.12);
    background-color: #fdf8fc;
    box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 0.7) var(--muvuki-paper-edge);
    color: var(--shy-neutral-950);
    font-size: calc(var(--muvuki-card-width) * 0.5);
    font-weight: 700;
    line-height: 1;
    vertical-align: middle;
    animation-name: muvuki-flip;
    animation-duration: 350ms;
  }

  svg {
    width: calc(var(--muvuki-card-width) * 0.4);
    height: calc(var(--muvuki-card-width) * 0.4);
    fill: currentColor;
  }
`;

/** Carta de baralho comum. Nula: virada para baixo. O tamanho vem de `--muvuki-card-width`. */
@Component({
  selector: 'mv-suit-card',
  template: `
    @if (card(); as card) {
      <span class="card" role="img" [class.red]="card.suit % 2 === 1" [attr.aria-label]="label()">
        @if (card.rank) {
          <span>{{ rank() }}</span>
          <svg viewBox="0 0 24 24"><path [attr.d]="suit()" /></svg>
        } @else {
          <svg class="monkey" viewBox="0 0 48 44">
            <path
              d="M7 15A6 6 0 1 0 7 27ZM41 15A6 6 0 1 1 41 27ZM24 2A18 19 0 1 0 24 40A18 19 0 1 0 24 2Z"
              fill="#8a5a33"
            />
            <path
              d="M17 10A8 9 0 1 0 17 28A8 9 0 1 0 17 10ZM31 10A8 9 0 1 0 31 28A8 9 0 1 0 31 10ZM24 23A12 8.500 0 1 0 24 40A12 8.500 0 1 0 24 23Z"
              fill="#f2c79a"
            />
            <circle cx="18" cy="19" r="2.500" />
            <circle cx="30" cy="19" r="2.500" />
            <path d="M17 30Q24 37 31 30" fill="none" stroke="currentColor" stroke-width="2.200" />
          </svg>
        }
      </span>
    } @else {
      <span class="card back" role="img" [attr.aria-label]="i18n.text().hiddenCard"></span>
    }
  `,
  styles: `
    ${CARD}
    .red {
      color: var(--muvuki-danger);
    }

    .monkey {
      width: calc(var(--muvuki-card-width) * 0.9);
      height: calc(var(--muvuki-card-width) * 0.9);
    }

    .back {
      background-color: var(--shy-primary-700);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuitCardFace {
  readonly card = input.required<SuitCard | null>();
  protected readonly i18n = inject(I18n);
  protected readonly rank = computed(() => rankName(this.card()?.rank ?? 0));
  protected readonly suit = computed(() => SUITS[this.card()?.suit ?? 0]!);
  protected readonly label = computed(() => {
    const { suitCard, suits, oldmaidCard } = this.i18n.text();
    if (this.card()?.rank === 0) return oldmaidCard;
    return suitCard(this.rank(), suits[this.card()?.suit ?? 0]!);
  });
}

/** Forma e cor de uma das quatro tintas. O tamanho vem de `--muvuki-ink-size`. */
@Component({
  selector: 'mv-ink',
  template: `
    <svg viewBox="0 0 24 24" role="img" [attr.aria-label]="name()" [style.fill]="fill()">
      <path [attr.d]="shape()" />
    </svg>
  `,
  styles: `
    svg {
      display: inline-block;
      width: var(--muvuki-ink-size, calc(var(--shy-responsive-unit) * 12));
      height: var(--muvuki-ink-size, calc(var(--shy-responsive-unit) * 12));
      vertical-align: middle;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ink {
  readonly ink = input.required<number>();
  /** Escura, para aparecer por cima da própria cor. */
  readonly dark = input(false, { transform: booleanAttribute });
  private readonly i18n = inject(I18n);
  protected readonly name = computed(() => this.i18n.inks()[this.ink()]!);
  protected readonly shape = computed(() => SHAPES[this.ink()]!);
  protected readonly fill = computed(() =>
    this.dark() ? 'var(--muvuki-on-player)' : `var(--muvuki-ink-${this.ink()})`,
  );
}

/** Carta da Última Carta. */
@Component({
  selector: 'mv-color-card',
  imports: [Ink],
  template: `
    <span
      class="card"
      role="img"
      [style.background-color]="background()"
      [attr.aria-label]="label()"
    >
      @if (symbol(); as symbol) {
        <svg viewBox="0 0 24 24"><path [attr.d]="symbol" /></svg>
      } @else if (text(); as text) {
        <span>{{ text }}</span>
      }
      @if (card().color; as color) {
        <mv-ink [ink]="color" dark />
      } @else if (card().color === 0) {
        <mv-ink [ink]="0" dark />
      } @else {
        <span class="wild">
          @for (ink of [0, 1, 2, 3]; track ink) {
            <mv-ink [ink]="ink" />
          }
        </span>
      }
    </span>
  `,
  styles: `
    ${CARD}
    mv-ink {
      --muvuki-ink-size: calc(var(--muvuki-card-width) * 0.3);

      line-height: 0;
    }

    .wild {
      display: grid;
      grid-template-columns: auto auto;
      row-gap: calc(var(--muvuki-card-width) * 0.05);
      column-gap: calc(var(--muvuki-card-width) * 0.05);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorCardFace {
  readonly card = input.required<ColorCard>();
  private readonly i18n = inject(I18n);
  protected readonly symbol = computed(() => SYMBOLS[this.card().value]);
  protected readonly text = computed(() => {
    const { value } = this.card();
    return value === 'wild' ? '' : value === 'wild4' ? '+4' : value === 'draw2' ? '+2' : value;
  });
  protected readonly background = computed(() => {
    const { color } = this.card();
    return color === null ? null : `var(--muvuki-ink-${color})`;
  });
  protected readonly label = computed(() => {
    const { color, value } = this.card();
    const name = this.i18n.text().cardValues[value] ?? value;
    return color === null ? name : `${name} ${this.i18n.inks()[color]!}`;
  });
}
