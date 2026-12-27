import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { MazeView } from '@muvuki/shared';
import { I18n } from '../i18n/i18n';

/** Mapa do labirinto. Quem o usa dá o tamanho dele. */
@Component({
  selector: 'mv-maze-map',
  templateUrl: './maze-map.html',
  styleUrl: './maze-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazeMap {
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
