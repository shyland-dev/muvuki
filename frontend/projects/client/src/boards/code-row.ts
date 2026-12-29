import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { Glyph } from '../glyph';
import { I18n } from '../i18n/i18n';

/** Cor e forma juntas: quem não distingue as cores usa a forma. */
export const CODE_COLORS = [
  '#ff6b6b',
  '#4b9bff',
  '#5bd37a',
  'var(--muvuki-ink-3)',
  '#ff9ec7',
  '#c9a4ff',
];

/** Uma senha ou tentativa: os símbolos e, se houver, as bolinhas com o resultado. */
@Component({
  selector: 'mv-code-row',
  imports: [Glyph],
  template: `
    <span class="pegs">
      @for (symbol of pegs(); track $index) {
        <span
          class="peg"
          [class.empty]="symbol === null"
          [style.background-color]="symbol === null ? null : colors[symbol]"
        >
          @if (symbol !== null) {
            <mv-glyph
              [symbol]="symbol"
              role="img"
              [attr.aria-label]="i18n.text().codeSymbols[symbol]"
            />
          } @else {
            ?
          }
        </span>
      }
    </span>
    @if (marks().length) {
      <span class="marks" role="img" [attr.aria-label]="i18n.text().codeMark(exact(), near())">
        @for (mark of marks(); track $index) {
          <span class="mark" [class.exact]="mark === 2" [class.near]="mark === 1"></span>
        }
      </span>
    }
  `,
  styles: `
    :host {
      --muvuki-glyph-size: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.62);

      display: grid;
      grid-auto-flow: column;
      align-items: center;
      justify-content: center;
      column-gap: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.3);
    }
    .pegs,
    .marks {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.15);
    }
    .marks {
      grid-template-rows: auto auto;
      row-gap: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.12);
    }
    .peg {
      display: grid;
      align-items: center;
      justify-items: center;
      width: var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20));
      height: var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20));
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
      color: var(--muvuki-outline);
      font-size: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.6);
      font-weight: 700;
      line-height: 1;
    }
    .empty {
      background-color: #3a2c44;
      color: #a596b0;
    }
    .mark {
      box-sizing: border-box;
      width: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.38);
      height: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.38);
      border-top-width: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.09);
      border-right-width: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.09);
      border-bottom-width: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.09);
      border-left-width: calc(var(--muvuki-peg, calc(var(--shy-responsive-unit) * 20)) * 0.09);
      border-top-style: solid;
      border-right-style: solid;
      border-bottom-style: solid;
      border-left-style: solid;
      border-top-color: #3a2c44;
      border-right-color: #3a2c44;
      border-bottom-color: #3a2c44;
      border-left-color: #3a2c44;
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
    }
    .near,
    .exact {
      border-top-color: var(--muvuki-accent-400);
      border-right-color: var(--muvuki-accent-400);
      border-bottom-color: var(--muvuki-accent-400);
      border-left-color: var(--muvuki-accent-400);
    }
    .exact {
      background-color: var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodeRow {
  /** Vazio: a senha escondida. */
  readonly values = input.required<readonly (number | null)[]>();
  readonly size = input(4);
  /** Nulos: sem as bolinhas do resultado. */
  readonly exact = input<number>(0);
  readonly near = input<number>(0);
  readonly marked = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  protected readonly colors = CODE_COLORS;
  protected readonly pegs = computed(() =>
    Array.from({ length: this.size() }, (_, slot) => this.values()[slot] ?? null),
  );
  protected readonly marks = computed(() =>
    this.marked()
      ? this.pegs().map((_, index) =>
          index < this.exact() ? 2 : index < this.exact() + this.near() ? 1 : 0,
        )
      : [],
  );
}
