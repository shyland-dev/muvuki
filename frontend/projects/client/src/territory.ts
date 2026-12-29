import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CONQUEST, type ConquestView } from '@muvuki/shared';
import { CELL_BOARD } from './boards/board-styles';
import { Tiles } from './boards/tiles';
import { Glyph } from './glyph';
import { I18n } from './i18n/i18n';

/** Mapa da Conquista. As casas em `targets` são botões. */
@Component({
  selector: 'mv-territory',
  imports: [Glyph, Tiles],
  template: `
    <mv-tiles [columns]="columns" [fills]="fills()" [rings]="rings()" />
    <div class="cells">
      @for (owner of game().cells; track $index) {
        <button
          type="button"
          [class.owned]="owner !== null"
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
    </div>
  `,
  styles: `
    ${CELL_BOARD}
    :host {
      --muvuki-glyph-size: calc(var(--muvuki-cell-size) * 0.6);
    }
    .cells {
      grid-template-columns: repeat(7, var(--muvuki-cell-size));
    }
    button {
      display: grid;
      align-items: center;
      justify-items: center;
    }
    .owned {
      color: var(--muvuki-on-player);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Territory {
  readonly game = input.required<ConquestView>();
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly columns = CONQUEST.columns;
  protected readonly fills = computed(() =>
    this.game().cells.map((owner) =>
      owner === null ? 'var(--muvuki-cell-strong)' : `var(--muvuki-team-${owner})`,
    ),
  );
  protected readonly rings = computed(() =>
    this.game().targets.map((cell) => ({ cell, color: 'white' })),
  );
  protected readonly row = (cell: number) => Math.floor(cell / CONQUEST.columns) + 1;
}
