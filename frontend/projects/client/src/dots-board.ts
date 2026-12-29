import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { DOTS, type DotsView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

const { side, lines } = DOTS;
/** Lado de um quadrado e folga em volta, na medida do desenho. */
const [BOX, EDGE] = [40, 8];
/** Largura da área de toque de cada linha. */
const REACH = 20;

/** O tabuleiro de Pontinhos. As linhas livres são botões. */
@Component({
  selector: 'mv-dots-board',
  template: `
    <svg [attr.viewBox]="viewBox">
      <rect x="-8" y="-8" width="100%" height="100%" rx="8" fill="var(--muvuki-frame)" />
      @for (owner of game().boxes; track $index) {
        <rect
          width="30"
          height="30"
          rx="5"
          [class.box]="owner !== null"
          [attr.x]="($index % side) * 40 + 5"
          [attr.y]="row($index) * 40 + 5"
          [attr.fill]="owner === null ? 'var(--muvuki-cell)' : colors()[owner]"
        />
      }
      @for (line of lines; track $index) {
        <path
          [attr.d]="line.path"
          [class.free]="game().lines[$index] === null"
          [class.last]="game().last === $index"
          [style.stroke]="colorOf($index)"
        />
      }
      @for (dot of dots; track $index) {
        <circle [attr.cx]="dot.x" [attr.cy]="dot.y" r="4.500" />
      }
      @if (active()) {
        @for (line of lines; track $index) {
          @if (game().lines[$index] === null) {
            <rect
              class="target"
              role="button"
              tabindex="0"
              [attr.x]="line.x"
              [attr.y]="line.y"
              [attr.width]="line.width"
              [attr.height]="line.height"
              [attr.aria-label]="i18n.text().dotsLine($index + 1)"
              (click)="pick.emit($index)"
              (keydown.enter)="pick.emit($index)"
              (keydown.space)="$event.preventDefault(); pick.emit($index)"
            />
          }
        }
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }

    path {
      stroke-width: 6;
      stroke-linecap: round;
    }

    .free {
      stroke: rgba(255, 255, 255, 0.14);
    }

    .last {
      stroke-width: 9;
    }

    circle {
      fill: white;
    }

    .box {
      animation-name: appear;
      animation-duration: 350ms;
    }

    .target {
      fill: transparent;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }

    .target:active {
      fill: rgba(255, 255, 255, 0.2);
    }

    @media (hover: hover) {
      .target:hover {
        fill: rgba(255, 255, 255, 0.2);
      }
    }

    @keyframes appear {
      from {
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DotsBoard {
  readonly game = input.required<DotsView>();
  readonly active = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly side = side;
  protected readonly viewBox = `${-EDGE} ${-EDGE} ${side * BOX + EDGE * 2} ${side * BOX + EDGE * 2}`;
  protected readonly dots = Array.from({ length: (side + 1) ** 2 }, (_, index) => ({
    x: (index % (side + 1)) * BOX,
    y: Math.floor(index / (side + 1)) * BOX,
  }));
  /** Na ordem de `dotLines`: as deitadas e depois as em pé. */
  protected readonly lines = Array.from({ length: lines }, (_, index) => {
    const isFlat = index < lines / 2;
    const columns = isFlat ? side : side + 1;
    const at = isFlat ? index : index - lines / 2;
    const [x, y] = [(at % columns) * BOX, Math.floor(at / columns) * BOX];
    const half = REACH / 2;
    return isFlat
      ? { path: `M${x} ${y}h${BOX}`, x: x + half, y: y - half, width: BOX - REACH, height: REACH }
      : { path: `M${x} ${y}v${BOX}`, x: x - half, y: y + half, width: REACH, height: BOX - REACH };
  });
  protected readonly colors = computed(() =>
    this.game().players.map((id) => this.socket.colorOf(id)),
  );

  protected row(box: number): number {
    return Math.floor(box / side);
  }

  protected colorOf(line: number): string | null {
    const owner = this.game().lines[line];
    return owner == null ? null : this.colors()[owner]!;
  }
}
