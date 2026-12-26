import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Arrow, Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type MazeView } from '@muvuki/shared';

@Component({
  selector: 'app-maze-stage',
  imports: [Arrow, Countdown, PlayerChip],
  templateUrl: './maze-stage.html',
  styleUrl: './maze-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazeStage {
  readonly game = input.required<MazeView>();
  protected readonly i18n = inject(I18n);
  protected readonly height = computed(() => this.game().cells.length / this.game().width);
  protected readonly viewBox = computed(
    () => `-1 -1 ${this.game().width * 10 + 2} ${this.height() * 10 + 2}`,
  );
  /** Só as paredes de cima e da esquerda de cada casa: as outras duas são das vizinhas. */
  protected readonly walls = computed(() => {
    const { cells, width } = this.game();
    const lines = cells.map((open, cell) => {
      const [x, y] = [(cell % width) * 10, Math.floor(cell / width) * 10];
      return `${open & 1 ? '' : `M${x} ${y}h10`}${open & 8 ? '' : `M${x} ${y}v10`}`;
    });
    return `${lines.join('')}M${width * 10} 0v${this.height() * 10}h${-width * 10}`;
  });

  protected x(cell: number): number {
    return (cell % this.game().width) * 10;
  }

  protected y(cell: number): number {
    return Math.floor(cell / this.game().width) * 10;
  }
}
