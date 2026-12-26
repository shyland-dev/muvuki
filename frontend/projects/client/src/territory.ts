import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CONQUEST, type ConquestView } from '@muvuki/shared';
import { Glyph } from './glyph';
import { I18n } from './i18n/i18n';

/** Mapa da Conquista. As casas em `targets` são botões. */
@Component({
  selector: 'mv-territory',
  imports: [Glyph],
  template: `
    @for (owner of game().cells; track $index) {
      <button
        type="button"
        class="cell"
        [class.rose]="owner === 0"
        [class.lime]="owner === 1"
        [class.target]="game().targets.includes($index)"
        [disabled]="!game().targets.includes($index)"
        [attr.aria-label]="i18n.text().conquestCell(row($index), ($index % columns) + 1)"
        (click)="pick.emit($index)"
      >
        @if (game().stars.includes($index)) {
          <mv-glyph [symbol]="3" />
        }
      </button>
    }
  `,
  styles: `
    :host {
      --muvuki-glyph-size: calc(var(--muvuki-cell-size) * 0.6);

      display: grid;
      grid-template-columns: repeat(7, var(--muvuki-cell-size));
      grid-auto-rows: var(--muvuki-cell-size);
      justify-content: center;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      column-gap: calc(var(--shy-responsive-unit) * 2);
    }
    .cell {
      display: grid;
      align-items: center;
      justify-items: center;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 3);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 3);
      background-color: var(--shy-neutral-700);
      color: white;
      transition-property: background-color;
      transition-duration: 300ms;
    }
    .rose {
      background-color: var(--muvuki-team-0);
      color: var(--muvuki-on-player);
    }
    .lime {
      background-color: var(--muvuki-team-1);
      color: var(--muvuki-on-player);
    }
    .target {
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 2) white;
      cursor: pointer;
      animation-name: territory-blink;
      animation-duration: 600ms;
      animation-iteration-count: infinite;
      animation-direction: alternate;
    }
    @keyframes territory-blink {
      to {
        opacity: 0.6;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Territory {
  readonly game = input.required<ConquestView>();
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly columns = CONQUEST.columns;
  protected readonly row = (cell: number) => Math.floor(cell / CONQUEST.columns) + 1;
}
