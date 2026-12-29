import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  effect,
  untracked,
} from '@angular/core';
import {
  Countdown,
  FRAME_EDGE,
  I18n,
  PlayerChip,
  PuzzleBoard,
  RoomSocket,
  resetOn,
  stepPath,
  wrongQueens,
  wrongSudoku,
  wrongSuns,
  isTyping,
} from '@muvuki/client';
import {
  FLASK_LEVELS,
  isFlaskDone,
  pourFlask,
  slideTile,
  type BoardPuzzleView,
} from '@muvuki/shared';

/** Um traço rápido passa por muitas casas: mandar uma por uma passaria do limite de mensagens. */
const SEND_MS = 200;

@Component({
  selector: 'app-puzzle-pad',
  imports: [Countdown, PlayerChip, PuzzleBoard],
  templateUrl: './puzzle-pad.html',
  styleUrl: './puzzle-pad.scss',
  host: { '(window:keydown)': 'type($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuzzlePad {
  readonly game = input.required<BoardPuzzleView>();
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
    if (game.id === 'sudoku') return wrongSudoku(game, this.cells());
    return game.id === 'suns' ? wrongSuns(game, this.cells()) : [];
  });
  /** A casa do Sudoku que recebe o próximo número, ou o frasco que vai despejar. */
  protected readonly selected = resetOn<number | null>(
    () => this.game().round,
    () => null,
  );
  /** O tabuleiro antes de cada jogada, para desfazer. */
  protected readonly past = resetOn<
    readonly { readonly cells: readonly number[]; readonly marks: readonly number[] }[]
  >(
    () => this.game().round,
    () => [],
  );
  /** Nestes, o tabuleiro volta ao começo em vez de esvaziar. */
  protected readonly restarts = computed(() =>
    ['slide', 'pipes', 'flasks'].includes(this.game().id),
  );
  protected readonly digits = [1, 2, 3, 4, 5, 6];
  /** Quantos de cada número do Sudoku ainda faltam. */
  protected readonly missing = computed(() =>
    [0, ...this.digits].map((digit) =>
      Math.max(0, this.digits.length - this.cells().filter((value) => value === digit).length),
    ),
  );
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isDrawing = false;
  /** Onde o dedo estava, em casas. */
  private last: readonly [number, number] = [0, 0];

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    // O que foi feito durante uma queda vai na volta.
    effect(() => {
      this.socket.connection();
      untracked(() => {
        if (this.past().length && this.isPlaying()) this.place(this.cells());
      });
    });
  }

  /** O Sudoku também se joga pelo teclado. */
  protected type(event: KeyboardEvent): void {
    const { id, size } = this.game();
    if (id !== 'sudoku' || !this.isPlaying() || isTyping(event)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    const step = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 }[key];
    if (step) {
      event.preventDefault();
      const from = this.selected();
      const next = (from ?? 0) + (from === null ? 0 : step);
      const isSide = Math.abs(step) === 1 && from !== null;
      if (next < 0 || next >= size * size) return;
      if (isSide && Math.floor(next / size) !== Math.floor(from / size)) return;
      this.selected.set(next);
    } else if (['0', 'Backspace', 'Delete'].includes(key)) this.write(0);
    else if (/^[1-6]$/.test(key)) this.write(Number(key));
  }

  protected tap(cell: number): void {
    const game = this.game();
    const cells = this.cells();
    if (game.id === 'sudoku') return this.selected.set(cell);
    if (game.id === 'flasks') return this.tapFlask(cell);
    if (game.id === 'slide') {
      const next = slideTile(game.size, cells, cell);
      if (next === cells) return;
      this.remember();
      return this.place(next);
    }
    this.remember();
    if (game.id === 'pipes')
      return this.place(cells.map((turns, index) => (index === cell ? (turns + 1) % 4 : turns)));
    const without = (list: readonly number[]) => list.filter((item) => item !== cell);
    if (this.game().id === 'suns')
      return this.place(cells.map((value, index) => (index === cell ? (value + 1) % 3 : value)));
    // Nas Rainhas: vazia, X, rainha e vazia de novo.
    if (cells.includes(cell)) return this.place(without(cells));
    if (!this.marks().includes(cell)) return this.marks.update((marks) => [...marks, cell]);
    this.marks.update(without);
    if (cells.length < this.game().size) this.place([...cells, cell]);
  }

  protected undo(): void {
    const past = this.past();
    const { cells, marks } = past.at(-1)!;
    this.past.set(past.slice(0, -1));
    if (this.game().id === 'flasks') this.selected.set(null);
    this.marks.set(marks);
    this.place(cells);
  }

  protected write(digit: number): void {
    const selected = this.selected();
    if (selected === null || this.cells()[selected] === digit) return;
    this.remember();
    this.place(this.cells().map((value, cell) => (cell === selected ? digit : value)));
  }

  protected down(event: PointerEvent): void {
    if (this.game().id !== 'path' || !event.isPrimary || !this.isPlaying()) return;
    event.preventDefault();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.isDrawing = true;
    this.remember();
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
    // Um toque que não mudou o traço não conta como jogada.
    if (this.isDrawing && this.past().at(-1)?.cells === this.cells())
      this.past.update((past) => past.slice(0, -1));
    this.isDrawing = false;
  }

  protected clear(): void {
    this.remember();
    this.marks.set([]);
    if (this.game().id === 'flasks') this.selected.set(null);
    this.place(this.start());
  }

  /** O primeiro toque pega o frasco, e o segundo despeja. Se não couber, pega o outro. */
  private tapFlask(flask: number): void {
    const [cells, from] = [this.cells(), this.selected()];
    const next = from === null ? cells : pourFlask(cells, from, flask);
    if (next !== cells) {
      this.remember();
      this.selected.set(null);
      return this.place(next);
    }
    const levels = cells.slice(flask * FLASK_LEVELS, (flask + 1) * FLASK_LEVELS);
    const canPour = !!levels[0] && !isFlaskDone(levels);
    this.selected.set(canPour && flask !== from ? flask : null);
  }

  private remember(): void {
    const step = { cells: this.cells(), marks: this.marks() };
    this.past.update((past) => [...past, step]);
  }

  private start(): readonly number[] {
    const game = this.game();
    if (game.id === 'suns' || game.id === 'sudoku') return game.given;
    if (game.id === 'slide' || game.id === 'flasks') return game.given;
    if (game.id === 'pipes') return game.pipes.map(() => 0);
    return game.id === 'path' ? game.numbers.slice(0, 1) : [];
  }

  private placeOf(event: PointerEvent): readonly [number, number] {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const { size } = this.game();
    const scale = (value: number, length: number) =>
      Math.min(
        size - 0.01,
        Math.max(0, ((value / length - FRAME_EDGE) / (1 - FRAME_EDGE * 2)) * size),
      );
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
