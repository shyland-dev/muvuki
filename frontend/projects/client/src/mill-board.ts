import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { MillBoard, PairBoard } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { resetOn } from './reset-on';
import { RoomSocket } from './room-socket';

export const isMill = (board: PairBoard): board is MillBoard => 'mode' in board;

/** Em volta de cada quadrado, a partir do canto de cima, à esquerda. */
const AROUND = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]; // prettier-ignore
const REACH = [30, 20, 10];
const SPOTS = Array.from({ length: 24 }, (_, cell) => {
  const [x, y] = AROUND[cell % 8]!;
  const reach = REACH[Math.floor(cell / 8)]!;
  return { cell, x: 36 + x! * reach, y: 36 + y! * reach };
});

/** Tabuleiro de Trilha, na largura de quem o usa. Um toque põe ou tira a peça; para andar, um escolhe e outro leva. */
@Component({
  selector: 'mv-mill-board',
  template: `
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <rect width="72" height="72" rx="3" fill="var(--muvuki-wood-light)" />
      <path
        d="M6 6H66V66H6ZM16 16H56V56H16ZM26 26H46V46H26ZM36 6V26M36 46V66M6 36H26M46 36H66"
        fill="none"
        stroke="var(--muvuki-wood)"
        stroke-width="1.2"
        stroke-linejoin="round"
      />
      @for (spot of spots; track spot.cell) {
        <circle [attr.cx]="spot.x" [attr.cy]="spot.y" r="1.6" fill="var(--muvuki-wood)" />
      }
      @for (piece of pieces(); track piece.cell) {
        @if (piece.isMarked) {
          <circle [attr.cx]="piece.x" [attr.cy]="piece.y" r="5" fill="#ffffff" />
        }
        <circle
          [attr.cx]="piece.x"
          [attr.cy]="piece.y"
          class="piece"
          r="4"
          [attr.fill]="piece.color"
          stroke="var(--muvuki-outline)"
          stroke-width="0.6"
        />
        <circle
          [attr.cx]="piece.x"
          [attr.cy]="piece.y"
          r="2.1"
          fill="none"
          stroke="var(--muvuki-outline)"
          stroke-opacity="0.45"
          stroke-width="0.5"
        />
      }
      @for (target of targets(); track target.cell) {
        <circle
          class="target"
          [class.removing]="board().mode === 'remove'"
          [attr.cx]="target.x"
          [attr.cy]="target.y"
          [attr.r]="board().mode === 'remove' ? 5 : 2.6"
        />
      }
    </svg>
    @for (spot of buttons(); track spot.cell) {
      <button
        type="button"
        [attr.aria-label]="i18n.text().millSpot(spot.cell + 1)"
        [attr.aria-pressed]="chosen() === spot.cell"
        [style.left.%]="((spot.x - 5) / 72) * 100"
        [style.top.%]="((spot.y - 5) / 72) * 100"
        (click)="touch(spot.cell)"
      ></button>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
    }
    svg {
      display: block;
      width: 100%;
    }
    .target {
      fill: var(--muvuki-accent-400);
      stroke: var(--muvuki-outline);
      stroke-width: 0.6;
    }
    .removing {
      fill: none;
      stroke: var(--muvuki-danger);
      stroke-width: 1.6;
    }
    button {
      position: absolute;
      width: 13.9%;
      height: 13.9%;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      color: inherit;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MillBoardView {
  readonly board = input.required<MillBoard>();
  readonly playable = input(false, { transform: booleanAttribute });
  /** Cores no lugar das dos jogadores, para o guia. */
  readonly colors = input<readonly string[] | null>(null);
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly spots = SPOTS;
  private readonly socket = inject(RoomSocket);
  /** A peça escolhida para andar. */
  protected readonly chosen = resetOn<number | null>(
    () => this.board().moves,
    () => null,
  );
  protected readonly pieces = computed(() => {
    const { cells, players, last, line } = this.board();
    const colors = this.colors() ?? players.map((id) => this.socket.colorOf(id));
    return SPOTS.filter(({ cell }) => cells[cell]).map((spot) => ({
      ...spot,
      color: colors[cells[spot.cell]! - 1]!,
      isMarked: line.includes(spot.cell) || last?.[1] === spot.cell || this.chosen() === spot.cell,
    }));
  });
  private readonly steps = computed(() =>
    this.playable()
      ? this.board().steps.map((step, option) => ({
          option,
          from: Math.floor(step / 32),
          to: step % 32,
        }))
      : [],
  );
  protected readonly targets = computed(() => {
    const isMoving = this.board().mode === 'move';
    const cells = this.steps()
      .filter(({ from }) => !isMoving || from === this.chosen())
      .map(({ to }) => to);
    return SPOTS.filter(({ cell }) => cells.includes(cell));
  });
  protected readonly buttons = computed(() => {
    const cells = new Set(this.steps().map(({ from }) => from));
    for (const { cell } of this.targets()) cells.add(cell);
    return SPOTS.filter(({ cell }) => cells.has(cell));
  });

  protected touch(cell: number): void {
    const isMoving = this.board().mode === 'move';
    const step = this.steps().find(
      ({ from, to }) => to === cell && (!isMoving || from === this.chosen()),
    );
    if (step) this.pick.emit(step.option);
    else this.chosen.set(cell);
  }
}
