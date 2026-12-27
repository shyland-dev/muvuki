import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, QueensBoard, RoomSocket, resetOn } from '@muvuki/client';
import { type QueensView } from '@muvuki/shared';

@Component({
  selector: 'app-queens-pad',
  imports: [Countdown, PlayerChip, QueensBoard],
  templateUrl: './queens-pad.html',
  styleUrl: './queens-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QueensPad {
  readonly game = input.required<QueensView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you()),
  );
  protected readonly isPlaying = computed(
    () => this.game().phase === 'playing' && this.board()?.timeMs === null,
  );
  /** O tabuleiro vive no celular e só recomeça na rodada seguinte. */
  protected readonly queens = resetOn(
    () => this.game().round,
    () => this.game().yourCells,
  );
  protected readonly marks = resetOn<readonly number[]>(
    () => this.game().round,
    () => [],
  );
  /** Rainhas que se atacam. */
  protected readonly wrong = computed(() => {
    const { size, regions } = this.game();
    return this.queens().filter((cell) =>
      this.queens().some((other) => {
        if (other === cell) return false;
        const across = Math.abs((other % size) - (cell % size));
        const down = Math.abs(Math.floor(other / size) - Math.floor(cell / size));
        return !across || !down || (across === 1 && down === 1) || regions[other] === regions[cell];
      }),
    );
  });

  /** Vazia, X, rainha e vazia de novo. */
  protected tap(cell: number): void {
    const without = (cells: readonly number[]) => cells.filter((item) => item !== cell);
    if (this.queens().includes(cell)) this.place(without(this.queens()));
    else if (this.marks().includes(cell)) {
      if (this.queens().length === this.game().size) return this.marks.update(without);
      this.marks.update(without);
      this.place([...this.queens(), cell]);
    } else this.marks.update((marks) => [...marks, cell]);
  }

  protected clear(): void {
    this.marks.set([]);
    this.place([]);
  }

  private place(cells: readonly number[]): void {
    this.queens.set(cells);
    this.socket.act({ type: 'cells', round: this.game().round, values: cells });
  }
}
