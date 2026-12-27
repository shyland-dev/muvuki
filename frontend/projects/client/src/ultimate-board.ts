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
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Lado do desenho: três tabuleiros de 30 e dois espaços de 2. Cada casa tem 10. */
const SIDE = 94;
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** X e O, em uma casa de 10. */
const SHAPES = ['M2.8 2.8L7.2 7.2M7.2 2.8L2.8 7.2', 'M5 2.6a2.4 2.4 0 1 0 .01 0'];

export const isUltimate = (board: PairBoard): board is UltimateBoard => 'owners' in board;

/** Tabuleiro do Super Jogo da Velha, na largura de quem o usa. Com `playable`, as casas permitidas são botões. */
@Component({
  selector: 'mv-ultimate-board',
  template: `
    <svg viewBox="0 0 94 94" aria-hidden="true">
      <rect width="94" height="94" rx="3" fill="var(--shy-neutral-600)" />
      @for (small of nine; track small) {
        <g [attr.transform]="at(small, 32)">
          <rect
            width="30"
            height="30"
            rx="2"
            [attr.fill]="isOpen(small) ? 'var(--shy-neutral-800)' : 'var(--shy-neutral-950)'"
          />
          <path class="lines" d="M10 2V28M20 2V28M2 10H28M2 20H28" />
          <g [class.decided]="board().owners[small]">
            @for (spot of nine; track spot) {
              @let cell = small * 9 + spot;
              @if (board().cells[cell]; as mark) {
                <g [attr.transform]="at(spot, 10)">
                  @if (board().last === cell) {
                    <rect x="0.6" y="0.6" width="8.8" height="8.8" rx="1" class="last" />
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
              x="0.6"
              y="0.6"
              width="28.8"
              height="28.8"
              rx="1.6"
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

    path,
    .open {
      fill: none;
    }

    .lines {
      stroke: var(--shy-neutral-600);
      stroke-width: 0.7;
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
      animation-iteration-count: infinite;
      animation-direction: alternate;
    }

    button {
      position: absolute;
      width: 10.638%;
      height: 10.638%;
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
    return (value / SIDE) * 100;
  }
}
