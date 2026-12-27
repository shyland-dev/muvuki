import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { MancalaBoard, PairBoard } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

export const isMancala = (board: PairBoard): board is MancalaBoard => 'captured' in board;

const PITS = 6;
const SIDE = PITS + 1;
/** Sementes desenhadas. Acima disso, o número já conta a história. */
const SHOWN = 14;

/** Tabuleiro de Mancala, na largura de quem o usa. No aparelho, o lado de quem vê fica embaixo. */
@Component({
  selector: 'mv-mancala-board',
  template: `
    <svg viewBox="0 0 96 42" aria-hidden="true">
      <rect width="96" height="42" rx="4" fill="#8a5a2b" />
      @for (hole of holes(); track $index) {
        <rect
          [attr.x]="hole.x - hole.width / 2"
          [attr.y]="hole.y - hole.height / 2"
          [attr.width]="hole.width"
          [attr.height]="hole.height"
          rx="5.5"
          fill="#5c3716"
          [attr.stroke]="hole.stroke"
          stroke-width="1.2"
        />
        @for (seed of hole.seeds; track $index) {
          <circle [attr.cx]="seed.x" [attr.cy]="seed.y" r="1.35" [attr.fill]="seed.fill" />
        }
        <text
          [attr.x]="hole.x"
          [attr.y]="hole.labelY"
          text-anchor="middle"
          font-size="6"
          font-weight="700"
          fill="#ffffff"
        >
          {{ hole.count }}
        </text>
      }
    </svg>
    @if (playable()) {
      <div class="pits">
        @for (pit of pits(); track pit.option) {
          <button
            type="button"
            [attr.aria-label]="i18n.text().mancalaPit(pit.option + 1, pit.count)"
            [disabled]="!pit.count"
            (click)="pick.emit(pit.option)"
          ></button>
        }
      </div>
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
    /* A fileira de baixo do desenho, entre os dois depósitos. */
    .pits {
      display: grid;
      position: absolute;
      top: 50%;
      right: 13.5%;
      bottom: 0;
      left: 13.5%;
      grid-template-columns: repeat(6, 1fr);
    }
    button {
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      cursor: pointer;
    }
    button:not(:disabled) {
      animation-name: mancala-glow;
      animation-duration: 900ms;
      animation-iteration-count: infinite;
      animation-direction: alternate;
    }
    @keyframes mancala-glow {
      to {
        background-color: rgba(255, 255, 255, 0.14);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MancalaBoardView {
  readonly board = input.required<MancalaBoard>();
  readonly playable = input(false, { transform: booleanAttribute });
  /** Cores no lugar das dos jogadores, para o guia. */
  readonly colors = input<readonly string[] | null>(null);
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  /** O lado que fica embaixo. */
  private readonly bottom = computed(() =>
    this.board().players[1] === (this.socket.room()?.you ?? null) ? 1 : 0,
  );
  protected readonly pits = computed(() =>
    Array.from({ length: PITS }, (_, option) => ({
      option,
      count: this.board().cells[this.bottom() * SIDE + option]!,
    })),
  );
  protected readonly holes = computed(() => {
    const { cells, players, last } = this.board();
    const colors = this.colors() ?? players.map((id) => this.socket.colorOf(id));
    return cells.map((_, position) => {
      // `position` conta a partir de quem está embaixo.
      const index = (position + this.bottom() * SIDE) % (SIDE * 2);
      const side = Math.floor(index / SIDE);
      const isTop = position >= SIDE;
      const column = position % SIDE;
      const isStore = column === PITS;
      const count = cells[index]!;
      const x = isStore
        ? isTop
          ? 7.5
          : 88.5
        : isTop
          ? 76.75 - column * 11.5
          : 19.25 + column * 11.5;
      const y = isStore ? 18 : isTop ? 14.5 : 27.5;
      const seeds = Array.from({ length: Math.min(count, SHOWN) }, (_, seed) => {
        // Espiral de girassol: espalha sem encostar.
        const radius = 1.12 * Math.sqrt(seed + 0.3);
        const angle = seed * 2.4;
        return {
          x: x + radius * Math.cos(angle),
          y: y + radius * Math.sin(angle) * (isStore ? 2 : 1),
          fill: ['#ffd23f', '#ff9f1c', '#fff6e3'][seed % 3]!,
        };
      });
      return {
        x,
        y,
        count,
        seeds,
        width: isStore ? 11.5 : 10,
        height: isStore ? 23 : 11,
        labelY: isStore ? 38.5 : isTop ? 7 : 39.5,
        stroke: index === last ? '#ffffff' : colors[side]!,
      };
    });
  });
}
