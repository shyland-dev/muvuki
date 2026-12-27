import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { LettersView } from '@muvuki/shared';

/** As letras da Letra Queimada: as que já saíram ficam apagadas. O lado vem de `--muvuki-letter-size`. */
@Component({
  selector: 'mv-letter-ring',
  template: `
    @for (item of letters(); track item.letter) {
      <span [class.used]="item.used">{{ item.letter }}</span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(8, var(--muvuki-letter-size));
      grid-auto-rows: var(--muvuki-letter-size);
      justify-content: center;
      row-gap: calc(var(--muvuki-letter-size) * 0.14);
      column-gap: calc(var(--muvuki-letter-size) * 0.14);
    }

    span {
      display: grid;
      align-items: center;
      justify-items: center;
      border-top-left-radius: calc(var(--muvuki-letter-size) * 0.2);
      border-top-right-radius: calc(var(--muvuki-letter-size) * 0.2);
      border-bottom-right-radius: calc(var(--muvuki-letter-size) * 0.2);
      border-bottom-left-radius: calc(var(--muvuki-letter-size) * 0.2);
      background-color: #ffb454;
      color: #3a1200;
      font-size: calc(var(--muvuki-letter-size) * 0.6);
      font-weight: 700;
      line-height: 1;
      transition-property: background-color, color, transform;
      transition-duration: 400ms;
    }

    .used {
      background-color: #35202a;
      color: #7d5f6c;
      transform: scale(0.86);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LetterRing {
  readonly letters = input.required<LettersView['letters']>();
}
