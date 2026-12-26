import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Domino, I18n, PlayerChip } from '@muvuki/client';
import { type DominoView } from '@muvuki/shared';

@Component({
  selector: 'app-domino-stage',
  imports: [Countdown, Domino, PlayerChip],
  templateUrl: './domino-stage.html',
  styleUrl: './domino-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DominoStage {
  readonly game = input.required<DominoView>();
  protected readonly i18n = inject(I18n);
  protected readonly isLong = computed(() => this.game().chain.length > 24);
  /** A fila vai e volta, como numa mesa: nas linhas de volta, as peças viram. */
  protected readonly places = computed(() => {
    const columns = this.isLong() ? 11 : 8;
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
