import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { PairBoard, TableBoard, TableView } from '@muvuki/shared';
import { tilePath } from './boards/tiles';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Em uma casa de 10: peão, cavalo, bispo, torre, dama e rei, cada um sobre a mesma base. */
const BASE = 'M2.300 7.500h5.400v1.200H2.300z';
const CHESS = [
  'M5 1.900a1.500 1.500 0 0 1 1.100 2.500C6.600 5 6.800 6 7 7H3c.2-1 .4-2 .9-2.600A1.500 1.500 0 0 1 5 1.900z',
  'M3 7c0-1.700 1.600-2.100 1.600-3L3 5l-.9-.9L4 2.100 4.200 1.100l1 .8C7.200 2.200 7.700 4.500 7.300 7z',
  'M5 1l.6.9C7 3.100 7 4.400 6.100 5.300L6.600 7H3.400l.5-1.700C3 4.400 3 3.100 4.400 1.900z',
  'M2.600 1.800h1.200v.9h.6v-.9h1.200v.9h.6v-.9h1.200v2.100l-.8.700.300 2.400H3.100l.3-2.400-.8-.7z',
  'M1.700 2.500l1.700 1.600.3-2.500L5 3.900l1.300-2.300.3 2.500 1.700-1.600L7.300 7H2.700z',
  'M4.500.700h1v.7h.8v.9h-.8v.7C7.300 2.700 8.500 4 7.300 5.600L6.900 7H3.100l-.4-1.400C1.500 4 2.700 2.700 4.500 3v-.7h-.8v-.9h.8z',
].map((path) => path + BASE);
const DISC = 'M5 1.400a3.600 3.600 0 1 0 .01 0z';
const CROWN = 'M3 3.600l1.100 1 .9-1.500.9 1.500 1.100-1-.5 2.900h-3z';

/** Um anel dentro da peça redonda, como na Trilha e no Resta Um. */
const RING = 'M5 3.100a1.900 1.900 0 1 0 .01 0z';
/** Margem da moldura, em volta das casas de 10. */
const EDGE = 1;

export const isTable = (board: PairBoard): board is TableBoard => 'legal' in board;

/**
 * Tabuleiro de Xadrez, Damas ou Reversi, na largura de quem o usa. Com `playable`, um toque escolhe a peça e outro o
 * destino. Quem começa em cima vê o tabuleiro girado.
 */
@Component({
  selector: 'mv-table-board',
  template: `
    <svg [attr.viewBox]="viewBox()" aria-hidden="true">
      <rect x="-1" y="-1" width="100%" height="100%" rx="3" fill="var(--muvuki-frame)" />
      <path [attr.d]="tiles()[0]" fill="var(--muvuki-cell-strong)" />
      <path [attr.d]="tiles()[1]" fill="var(--muvuki-cell)" />
      @for (cell of board().last; track $index) {
        <path class="last" [attr.d]="tile(x(cell), y(cell))" />
      }
      @if (danger() !== null) {
        <path class="danger" [attr.d]="tile(x(danger()!), y(danger()!))" />
      }
      @if (chosen() !== null) {
        <path class="chosen" [attr.d]="tile(x(chosen()!), y(chosen()!))" />
      }
      @for (piece of pieces(); track piece.cell) {
        <g [attr.transform]="'translate(' + x(piece.cell) + ' ' + y(piece.cell) + ')'">
          <g
            [class.moved]="piece.cell === board().last?.[1]"
            [style.--muvuki-from-x]="slideX() + '%'"
            [style.--muvuki-from-y]="slideY() + '%'"
          >
            <path class="piece" [attr.d]="piece.path" [attr.fill]="piece.color" />
            @if (piece.isKing) {
              <path [attr.d]="crown" fill="var(--muvuki-outline)" />
            } @else if (game() !== 'chess') {
              <path class="ring" [attr.d]="ring" />
            }
          </g>
        </g>
      }
      @for (target of targets(); track target.cell) {
        <circle
          class="target"
          r="1.700"
          [attr.cx]="x(target.cell) + 5"
          [attr.cy]="y(target.cell) + 5"
        />
      }
    </svg>
    @for (cell of sources(); track cell) {
      <button
        type="button"
        [attr.aria-label]="nameOf(cell)"
        [attr.aria-pressed]="chosen() === cell"
        [style.left.%]="percent(x(cell))"
        [style.top.%]="percent(y(cell))"
        [style.width.%]="percent(10) - percent(0)"
        [style.height.%]="percent(10) - percent(0)"
        (click)="select(cell)"
      ></button>
    }
    @for (target of targets(); track target.cell) {
      <button
        type="button"
        class="goal"
        [attr.aria-label]="nameOf(target.cell)"
        [style.left.%]="percent(x(target.cell))"
        [style.top.%]="percent(y(target.cell))"
        [style.width.%]="percent(10) - percent(0)"
        [style.height.%]="percent(10) - percent(0)"
        (click)="pick.emit(target.option)"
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

    .piece {
      stroke: var(--muvuki-outline);
      stroke-width: 0.6;
      stroke-linejoin: round;
    }

    .ring {
      fill: none;
      stroke: var(--muvuki-outline);
      stroke-width: 0.5;
      opacity: 0.45;
    }

    .last {
      fill: rgba(255, 255, 255, 0.2);
    }

    .chosen {
      fill: rgba(198, 245, 54, 0.45);
    }

    .danger {
      fill: var(--muvuki-danger);
    }

    .target {
      fill: var(--muvuki-accent-400);
      stroke: var(--muvuki-outline);
      stroke-width: 0.5;
    }

    button {
      position: absolute;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      cursor: pointer;
      touch-action: manipulation;
    }

    button:active {
      background-color: rgba(255, 255, 255, 0.3);
    }

    @media (hover: hover) {
      button:hover {
        background-color: rgba(255, 255, 255, 0.16);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableBoardView {
  readonly board = input.required<TableBoard>();
  readonly game = input.required<TableView['id']>();
  /** Cores dos dois. Sem elas, as dos jogadores da sala. */
  readonly colors = input<readonly string[]>();
  readonly playable = input(false, { transform: booleanAttribute });
  /** A posição do lance na lista `legal`. */
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly crown = CROWN;
  protected readonly ring = RING;
  protected readonly tile = tilePath;
  /** Vale só para o lance em que foi feita. */
  private readonly selection = signal<{ readonly cell: number; readonly move: number } | null>(
    null,
  );
  protected readonly side = computed(() => Math.sqrt(this.board().cells.length));
  private readonly isTurned = computed(
    () =>
      this.game() !== 'reversi' && this.board().players[1] === (this.socket.room()?.you ?? null),
  );
  private readonly palette = computed(
    () => this.colors() ?? this.board().players.map((id) => this.socket.colorOf(id)),
  );
  protected readonly viewBox = computed(() => {
    const size = this.side() * 10 + EDGE * 2;
    return `${-EDGE} ${-EDGE} ${size} ${size}`;
  });
  /** As casas claras e as escuras. No Reversi, são todas iguais. */
  protected readonly tiles = computed(() => {
    const side = this.side();
    const isPlain = this.game() === 'reversi';
    const paths = ['', ''];
    this.board().cells.forEach((_, cell) => {
      const [x, y] = [cell % side, Math.floor(cell / side)];
      paths[isPlain ? 1 : (x + y) % 2] += tilePath(x * 10, y * 10);
    });
    return paths;
  });
  protected readonly pieces = computed(() => {
    const isChess = this.game() === 'chess';
    return this.board().cells.flatMap((piece, cell) => {
      if (!piece) return [];
      const owner = isChess ? Number(piece > 6) : (piece + 1) % 2;
      return [
        {
          cell,
          path: isChess ? CHESS[(piece - 1) % 6]! : DISC,
          color: this.palette()[owner]!,
          isKing: !isChess && piece > 2,
        },
      ];
    });
  });
  /** O rei em xeque. */
  protected readonly danger = computed(() => {
    const { alert, cells, turn } = this.board();
    return alert && this.game() === 'chess' ? cells.indexOf(turn ? 12 : 6) : null;
  });
  private readonly moves = computed(() =>
    this.board().legal.map((move, option) => ({
      from: Math.floor(move / 64),
      cell: move % 64,
      option,
    })),
  );
  protected readonly sources = computed(() =>
    this.playable() && this.game() !== 'reversi'
      ? [...new Set(this.moves().map(({ from }) => from))]
      : [],
  );
  /** Com uma peça só para mexer, ela já vem escolhida. */
  protected readonly chosen = computed(() => {
    const sources = this.sources();
    const selection = this.selection();
    if (selection?.move === this.board().moves && sources.includes(selection.cell))
      return selection.cell;
    return sources.length === 1 ? sources[0]! : null;
  });
  protected readonly targets = computed(() => {
    if (!this.playable()) return [];
    const isReversi = this.game() === 'reversi';
    return this.moves().filter(({ from }) => isReversi || from === this.chosen());
  });

  protected select(cell: number): void {
    const isSame = this.chosen() === cell;
    this.selection.set(isSame ? null : { cell, move: this.board().moves });
  }

  protected x(cell: number): number {
    return (this.seen(cell) % this.side()) * 10;
  }

  protected y(cell: number): number {
    return Math.floor(this.seen(cell) / this.side()) * 10;
  }

  /** De onde a última peça veio, em porcentagem do tabuleiro. */
  protected readonly slideX = computed(() => this.slide((cell) => this.x(cell)));
  protected readonly slideY = computed(() => this.slide((cell) => this.y(cell)));

  private slide(place: (cell: number) => number): number {
    const last = this.board().last;
    return last ? this.percent(place(last[0])) - this.percent(place(last[1])) : 0;
  }

  protected percent(value: number): number {
    return ((value + EDGE) / (this.side() * 10 + EDGE * 2)) * 100;
  }

  /** Como se diz a casa em voz alta: `e4`. */
  protected nameOf(cell: number): string {
    return 'abcdefgh'[cell % 8]! + (8 - Math.floor(cell / 8));
  }

  private seen(cell: number): number {
    return this.isTurned() ? this.board().cells.length - 1 - cell : cell;
  }
}
