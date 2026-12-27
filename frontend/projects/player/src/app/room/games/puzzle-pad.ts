import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
} from '@angular/core';
import {
  Countdown,
  I18n,
  PlayerChip,
  PuzzleBoard,
  RoomSocket,
  resetOn,
  stepPath,
  wrongQueens,
  wrongSuns,
} from '@muvuki/client';
import type { PuzzleView } from '@muvuki/shared';

/** Um traço rápido passa por muitas casas: mandar uma por uma passaria do limite de mensagens. */
const SEND_MS = 200;

@Component({
  selector: 'app-puzzle-pad',
  imports: [Countdown, PlayerChip, PuzzleBoard],
  templateUrl: './puzzle-pad.html',
  styleUrl: './puzzle-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuzzlePad {
  readonly game = input.required<PuzzleView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you()),
  );
  protected readonly isPlaying = computed(
    () => this.game().phase === 'playing' && this.board()?.timeMs === null,
  );
  /** O tabuleiro vive no aparelho e só recomeça na rodada seguinte. */
  protected readonly cells = resetOn(
    () => this.game().round,
    () => (this.game().yourCells.length ? this.game().yourCells : this.start()),
  );
  /** Os X das Rainhas. */
  protected readonly marks = resetOn<readonly number[]>(
    () => this.game().round,
    () => [],
  );
  protected readonly wrong = computed(() => {
    const game = this.game();
    if (game.id === 'queens') return wrongQueens(game, this.cells());
    return game.id === 'suns' ? wrongSuns(game, this.cells()) : [];
  });
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isDrawing = false;
  /** Onde o dedo estava, em casas. */
  private last: readonly [number, number] = [0, 0];

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected tap(cell: number): void {
    const cells = this.cells();
    const without = (list: readonly number[]) => list.filter((item) => item !== cell);
    if (this.game().id === 'suns')
      return this.place(cells.map((value, index) => (index === cell ? (value + 1) % 3 : value)));
    // Nas Rainhas: vazia, X, rainha e vazia de novo.
    if (cells.includes(cell)) return this.place(without(cells));
    if (!this.marks().includes(cell)) return this.marks.update((marks) => [...marks, cell]);
    this.marks.update(without);
    if (cells.length < this.game().size) this.place([...cells, cell]);
  }

  protected down(event: PointerEvent): void {
    if (this.game().id !== 'path' || !event.isPrimary || !this.isPlaying()) return;
    event.preventDefault();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.isDrawing = true;
    this.last = this.placeOf(event);
    this.reach(this.last);
  }

  /** Um dedo rápido pula casas entre dois eventos: passa pelo meio do caminho. */
  protected move(event: PointerEvent): void {
    if (!this.isDrawing || !event.isPrimary || !this.isPlaying()) return;
    const [x, y] = this.placeOf(event);
    const [fromX, fromY] = this.last;
    const steps = Math.ceil(Math.hypot(x - fromX, y - fromY) * 4);
    for (let step = 1; step <= steps; step++)
      this.reach([fromX + ((x - fromX) * step) / steps, fromY + ((y - fromY) * step) / steps]);
    this.last = [x, y];
  }

  protected up(): void {
    this.isDrawing = false;
  }

  protected clear(): void {
    this.marks.set([]);
    this.place(this.start());
  }

  private start(): readonly number[] {
    const game = this.game();
    if (game.id === 'suns') return game.given;
    return game.id === 'path' ? game.numbers.slice(0, 1) : [];
  }

  private placeOf(event: PointerEvent): readonly [number, number] {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const { size } = this.game();
    const scale = (value: number, length: number) =>
      Math.min(size - 0.01, Math.max(0, (value / length) * size));
    return [scale(event.clientX - box.left, box.width), scale(event.clientY - box.top, box.height)];
  }

  private reach([x, y]: readonly [number, number]): void {
    const game = this.game();
    if (game.id !== 'path') return;
    const path = stepPath(game, this.cells(), Math.floor(y) * game.size + Math.floor(x));
    if (path !== this.cells()) this.place(path);
  }

  private place(cells: readonly number[]): void {
    this.cells.set(cells);
    const { round } = this.game();
    this.timer ??= setTimeout(() => {
      this.timer = undefined;
      // A rodada pode ter virado enquanto isso.
      if (round === this.game().round)
        this.socket.act({ type: 'cells', round, values: this.cells() });
    }, SEND_MS);
  }
}
