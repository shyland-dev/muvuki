import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { openCells, type PairBoard, type UltimateBoard } from '@muvuki/shared';
import { tilePath } from './boards/tiles';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Lado do desenho: três tabuleiros de 30 e dois espaços de 2. Cada casa tem 10. */
const SIDE = 94;
/** Margem da moldura. */
const EDGE = 1;
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** X e O, em uma casa de 10. */
const SHAPES = ['M2.8 2.8L7.2 7.2M7.2 2.8L2.8 7.2', 'M5 2.6a2.4 2.4 0 1 0 .01 0'];

export const isUltimate = (board: PairBoard): board is UltimateBoard => 'owners' in board;

/** Tabuleiro do Super Jogo da Velha, na largura de quem o usa. Com `playable`, as casas permitidas são botões. */
@Component({
  selector: 'mv-ultimate-board',
  template: `
    <svg viewBox="-1 -1 96 96" aria-hidden="true">
      <rect x="-1" y="-1" width="96" height="96" rx="3.5" fill="var(--muvuki-frame)" />
      @for (small of nine; track small) {
        <g [attr.transform]="at(small, 32)">
          <path
            class="tiles"
            [attr.d]="tiles"
            [attr.fill]="isOpen(small) ? 'var(--muvuki-cell-strong)' : 'var(--muvuki-cell)'"
          />
          <g [class.decided]="board().owners[small]">
            @for (spot of nine; track spot) {
              @let cell = small * 9 + spot;
              @if (board().cells[cell]; as mark) {
                <g [attr.transform]="at(spot, 10)">
                  @if (board().last === cell) {
                    <path class="last" [attr.d]="tile(0, 0)" />
                  }
                  <path
                    class="mark"
                    [attr.d]="shapes[mark - 1]"
                    [attr.stroke]="palette()[mark - 1]"
                  />
                </g>
              }
            }
          </g>
          @if (board().owners[small] === 1 || board().owners[small] === 2) {
            @let owner = board().owners[small]! - 1;
            <g transform="scale(3)">
              <path
                class="mark owner"
                [class.won]="board().line.includes(small)"
                [attr.d]="shapes[owner]"
                [attr.stroke]="palette()[owner]"
              />
            </g>
          }
          @if (isOpen(small)) {
            <rect
              class="open"
              x="-0.4"
              y="-0.4"
              width="30.8"
              height="30.8"
              rx="2.2"
              [attr.stroke]="palette()[board().turn]"
            />
          }
        </g>
      }
    </svg>
    @if (playable()) {
      @for (cell of open(); track cell) {
        <button
          type="button"
          [attr.aria-label]="i18n.text().ultimateCell(smallOf(cell) + 1, (cell % 9) + 1)"
          [style.left.%]="percent((smallOf(cell) % 3) * 32 + (cell % 3) * 10)"
          [style.top.%]="percent(row(smallOf(cell)) * 32 + row(cell % 9) * 10)"
          (click)="pick.emit(cell)"
        ></button>
      }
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

    .mark,
    .open {
      fill: none;
    }

    .mark {
      stroke-width: 1.5;
      stroke-linecap: round;
    }

    .last {
      fill: rgba(255, 255, 255, 0.22);
    }

    .open {
      stroke-width: 1.2;
    }

    /* Decidido: as marcas ficam no fundo, atrás da marca de quem venceu. */
    .decided {
      opacity: 0.25;
    }

    .owner {
      animation-name: ultimate-show;
      animation-duration: 400ms;
      animation-fill-mode: backwards;
    }

    .won {
      animation-name: ultimate-blink;
      animation-duration: 500ms;
      animation-iteration-count: 6;
      animation-direction: alternate;
    }

    button {
      position: absolute;
      width: 10.417%;
      height: 10.417%;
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

    @keyframes ultimate-show {
      from {
        opacity: 0;
      }
    }

    @keyframes ultimate-blink {
      to {
        opacity: 0.25;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UltimateBoardView {
  readonly board = input.required<UltimateBoard>();
  /** Cores dos dois. Sem elas, as dos jogadores da sala. */
  readonly colors = input<readonly string[]>();
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly nine = NINE;
  protected readonly shapes = SHAPES;
  protected readonly tile = tilePath;
  protected readonly tiles = NINE.map((spot) =>
    tilePath((spot % 3) * 10, Math.floor(spot / 3) * 10),
  ).join('');
  protected readonly palette = computed(
    () => this.colors() ?? this.board().players.map((id) => this.socket.colorOf(id)),
  );
  protected readonly open = computed(() => (this.playable() ? openCells(this.board()) : []));

  protected isOpen(small: number): boolean {
    const { result, owners, target } = this.board();
    return result === null && !owners[small] && (target === null || target === small);
  }

  protected at(index: number, step: number): string {
    return `translate(${(index % 3) * step} ${this.row(index) * step})`;
  }

  protected row(index: number): number {
    return Math.floor(index / 3);
  }

  /** O tabuleiro pequeno da casa. */
  protected smallOf(cell: number): number {
    return Math.floor(cell / 9);
  }

  protected percent(value: number): number {
    return ((value + EDGE) / (SIDE + EDGE * 2)) * 100;
  }
}
