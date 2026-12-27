import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { LUDO, type LudoTable } from '@muvuki/shared';
import { RoomSocket } from './room-socket';

type Spot = readonly [number, number];

/** O canto de baixo, à esquerda. Os outros são este girado. */
const LANE: readonly Spot[] = [[4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5]]; // prettier-ignore
const HOME: readonly Spot[] = [[5, 9], [5, 8], [5, 7], [5, 6]]; // prettier-ignore
const BASE: readonly Spot[] = [[0.9, 8.5], [2.1, 8.5]]; // prettier-ignore

const turned = ([x, y]: Spot, corner: number): Spot =>
  corner ? turned([10 - y, x], corner - 1) : [x, y];

/** Onde a peça fica, em casas do tabuleiro de 11 por 11. */
export function ludoSpot(corner: number, progress: number, token: number): Spot {
  if (progress < 0) return turned(BASE[token]!, corner);
  if (progress < LUDO.track) {
    const lane = Math.floor(progress / 10);
    return turned(LANE[progress % 10]!, (corner + lane) % 4);
  }
  if (progress < LUDO.goal) return turned(HOME[progress - LUDO.track]!, corner);
  return turned([5 + (token ? 0.3 : -0.3), 5.5], corner);
}

/** O dado aparece, e só então a peça sai. */
const WAIT_MS = 700;
const HOP_MS = 150;
const DONE = 99;

/** Tabuleiro de Ludo, na largura de quem o usa. A peça anda casa por casa, e a capturada só sai quando ela chega. */
@Component({
  selector: 'mv-ludo-board',
  template: `
    <svg viewBox="0 0 11 11" aria-hidden="true">
      <rect width="11" height="11" rx="0.4" fill="#dcc79a" />
      @for (corner of corners(); track $index) {
        <rect
          [attr.x]="corner.base[0]"
          [attr.y]="corner.base[1]"
          width="3.4"
          height="3.4"
          rx="0.7"
          [attr.fill]="corner.color"
          [attr.opacity]="corner.isUsed ? 0.9 : 0.25"
        />
        @for (cell of corner.slots; track $index) {
          <circle
            [attr.cx]="cell[0] + 0.5"
            [attr.cy]="cell[1] + 0.5"
            r="0.52"
            fill="#ffffff"
            opacity="0.55"
          />
        }
        @for (cell of corner.homes; track $index) {
          <rect
            [attr.x]="cell[0] + 0.12"
            [attr.y]="cell[1] + 0.12"
            width="0.76"
            height="0.76"
            rx="0.2"
            [attr.fill]="corner.color"
            [attr.opacity]="corner.isUsed ? 0.75 : 0.25"
          />
        }
      }
      @for (cell of lanes(); track $index) {
        <circle
          [attr.cx]="cell.x + 0.5"
          [attr.cy]="cell.y + 0.5"
          r="0.4"
          [attr.fill]="cell.color ?? '#ffffff'"
          stroke="#a88f5c"
          stroke-width="0.07"
        />
        @if (cell.color) {
          <path [attr.d]="star(cell.x, cell.y)" fill="#2a1740" opacity="0.6" />
        }
      }
      <rect x="4.95" y="4.95" width="1.1" height="1.1" rx="0.25" fill="#ffd23f" />
      @for (token of tokens(); track token.key) {
        <g
          [class.playable]="token.isPlayable"
          [attr.transform]="'translate(' + token.x + ' ' + token.y + ')'"
          (click)="choose(token)"
        >
          @if (token.isPlayable) {
            <circle class="halo" cx="0.5" cy="0.5" r="0.85" fill="#2a1740" />
          }
          <ellipse cx="0.5" cy="0.78" rx="0.36" ry="0.16" fill="rgba(0, 0, 0, 0.35)" />
          <path
            d="M0.18 0.78L0.36 0.34H0.64L0.82 0.78A0.32 0.12 0 0 1 0.18 0.78Z"
            [attr.fill]="token.color"
            stroke="#2a1740"
            stroke-width="0.07"
          />
          <circle
            cx="0.5"
            cy="0.24"
            r="0.22"
            [attr.fill]="token.color"
            stroke="#2a1740"
            stroke-width="0.07"
          />
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    /* A cabeça da peça passa da borda de cima. */
    svg {
      display: block;
      width: 100%;
      overflow-x: visible;
      overflow-y: visible;
    }
    .playable {
      cursor: pointer;
    }
    .halo {
      opacity: 0.25;
      animation-name: ludo-halo;
      animation-duration: 600ms;
      animation-iteration-count: infinite;
      animation-direction: alternate;
    }
    @keyframes ludo-halo {
      to {
        opacity: 0.6;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LudoBoard {
  readonly table = input.required<LudoTable>();
  /** De quem vê: um toque escolhe a peça. */
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  private readonly socket = inject(RoomSocket);
  /** Casas que a peça da jogada já andou. */
  private readonly hops = signal(DONE);
  private readonly step = computed(() => this.table().step);

  constructor() {
    effect((onCleanup) => {
      this.step();
      const { move } = untracked(this.table);
      if (!move) return this.hops.set(DONE);
      this.hops.set(0);
      let timer: ReturnType<typeof setInterval> | undefined;
      const wait = setTimeout(() => {
        this.hops.set(1);
        timer = setInterval(() => this.hops.update((hops) => hops + 1), HOP_MS);
      }, WAIT_MS);
      const end = setTimeout(() => clearInterval(timer), WAIT_MS + HOP_MS * 8);
      onCleanup(() => {
        clearTimeout(wait);
        clearTimeout(end);
        clearInterval(timer);
      });
    });
  }

  protected readonly corners = computed(() =>
    [0, 1, 2, 3].map((corner) => {
      const seat = this.table().seats.find((item) => item.corner === corner);
      return {
        isUsed: !!seat,
        color: seat ? this.socket.colorOf(seat.playerId) : '#b9a88a',
        base: ([[0.3, 7.3], [0.3, 0.3], [7.3, 0.3], [7.3, 7.3]] as const)[corner]!, // prettier-ignore
        homes: HOME.map((spot) => turned(spot, corner)),
        slots: BASE.map((spot) => turned(spot, corner)),
      };
    }),
  );
  protected readonly lanes = computed(() =>
    Array.from({ length: LUDO.track }, (_, cell) => {
      const [x, y] = ludoSpot(0, cell, 0);
      return { x, y, color: cell % 10 ? null : this.corners()[cell / 10]!.color };
    }),
  );
  protected readonly tokens = computed(() => {
    const { seats, move, turn, options } = this.table();
    const hops = this.hops();
    const isMoving = !!move && hops < Math.max(1, move.to - move.from);
    const placed = seats.flatMap(({ playerId, corner, tokens }, seat) =>
      tokens.map((progress, token) => {
        const isMover = isMoving && move.seat === seat && move.token === token;
        const hit =
          isMoving && move.hits.find((item) => item.seat === seat && item.token === token);
        const at = isMover ? move.from + hops : hit ? hit.from : progress;
        const [x, y] = ludoSpot(corner, at, token);
        const isPlayable = this.playable() && seat === turn && options.includes(token);
        const color = this.socket.colorOf(playerId);
        return { key: `${seat}-${token}`, token, x, y, color, isPlayable };
      }),
    );
    // Peças na mesma casa ficam lado a lado.
    return placed.map((item, index) => {
      const before = placed.slice(0, index).filter(({ x, y }) => x === item.x && y === item.y);
      return { ...item, x: item.x + before.length * 0.26, y: item.y - 0.12 };
    });
  });

  protected choose({ token, isPlayable }: { token: number; isPlayable: boolean }): void {
    if (isPlayable) this.pick.emit(token);
  }

  protected star(x: number, y: number): string {
    const points = Array.from({ length: 10 }, (_, index) => {
      const angle = (index * Math.PI) / 5 - Math.PI / 2;
      const radius = index % 2 ? 0.11 : 0.26;
      return `${(x + 0.5 + radius * Math.cos(angle)).toFixed(2)} ${(y + 0.5 + radius * Math.sin(angle)).toFixed(2)}`;
    });
    return `M${points.join('L')}Z`;
  }
}
