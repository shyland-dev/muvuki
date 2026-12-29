import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PuzzleView } from '@muvuki/shared';
import { RoomSocket } from '../room-socket';
import { PuzzleBoard } from './puzzle-board';

/**
 * O tabuleiro de uma pessoa em miniatura. Durante a rodada, os que entregariam a resposta mostram só o quanto já foi
 * preenchido (`filled` ou, sem ele, `count`). A largura vem de quem usa.
 */
@Component({
  selector: 'mv-puzzle-mini',
  imports: [PuzzleBoard],
  template: `
    @if (tiles(); as cells) {
      <mv-puzzle-board [game]="game()" [cells]="cells" />
    } @else {
      <svg [attr.viewBox]="viewBox()" aria-hidden="true">
        @for (cell of cells(); track $index) {
          <rect
            width="0.93"
            height="0.93"
            rx="0.15"
            [attr.x]="($index % columns()) + 0.035"
            [attr.y]="row($index) + 0.035"
            [attr.fill]="fillOf(cell)"
          />
        }
      </svg>
    }
  `,
  styles: `
    /* Bordas e cantos do tabuleiro encolhem junto com ele. */
    :host {
      --muvuki-mini-unit: calc(var(--shy-responsive-unit) * 0.2);

      display: block;
      contain: layout paint;
    }

    mv-puzzle-board {
      --shy-responsive-unit: var(--muvuki-mini-unit);
    }

    svg {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuzzleMini {
  readonly game = input.required<PuzzleView>();
  readonly board = input.required<PuzzleView['boards'][number]>();
  private readonly socket = inject(RoomSocket);
  /** Na Senha, as tentativas contam mais que os últimos símbolos, até no resultado. */
  protected readonly tiles = computed(() =>
    this.game().id === 'code' ? null : this.board().cells,
  );
  /** Na Senha, cada tentativa é uma coluna: em pé, ela seria alta demais. */
  protected readonly columns = computed(() => {
    const { id, size, total } = this.game();
    return id === 'code' ? total : size;
  });
  /** 0: vazia. 1: preenchida. 2: na Senha, símbolo certo no lugar errado. */
  protected readonly cells = computed(() => {
    const { total, size, id } = this.game();
    const { filled, count } = this.board();
    if (id === 'code')
      return Array.from(
        { length: total * size },
        (_, cell) => filled?.[(cell % total) * size + Math.floor(cell / total)] ?? 0,
      );
    const length = id === 'queens' || id === 'path' ? total : size ** 2;
    return Array.from({ length }, (_, cell) => (filled ? (filled[cell] ?? 0) : +(cell < count)));
  });
  protected readonly viewBox = computed(
    () => `0 0 ${this.columns()} ${Math.ceil(this.cells().length / this.columns())}`,
  );

  protected row(cell: number): number {
    return Math.floor(cell / this.columns());
  }

  protected fillOf(cell: number): string {
    if (!cell) return 'rgba(255, 255, 255, 0.14)';
    return cell === 2 ? '#fdf8fc' : this.socket.colorOf(this.board().playerId);
  }
}
