import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { DominoView } from '@muvuki/shared';
import { Domino } from '../domino-tile';
import { I18n } from '../i18n/i18n';
import { PlayerChip } from '../player-chip';

/** Mesa do dominó, com o monte e quantas peças cada um tem. Com `compact`, no tamanho de um celular. */
@Component({
  selector: 'mv-domino-table',
  imports: [Domino, PlayerChip],
  templateUrl: './domino-table.html',
  styleUrl: './domino-table.scss',
  host: { '[class.compact]': 'compact()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DominoTable {
  readonly game = input.required<DominoView>();
  readonly compact = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  protected readonly isLong = computed(() => this.game().chain.length > 24);
  /** A fila vai e volta, como numa mesa: nas linhas de volta, as peças viram. */
  protected readonly places = computed(() => {
    const columns = this.compact() ? (this.isLong() ? 7 : 5) : this.isLong() ? 11 : 8;
    const { chain } = this.game();
    return chain.map(({ a, b }, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const isBack = row % 2 === 1;
      return {
        key: Math.min(a, b) * 10 + Math.max(a, b),
        tile: isBack ? { a: b, b: a } : { a, b },
        row: row + 1,
        column: isBack ? columns - column : column + 1,
        isEnd: index === 0 || index === chain.length - 1,
      };
    });
  });
}
