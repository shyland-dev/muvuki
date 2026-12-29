import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Margem da moldura de `board-styles.ts`, como fração da largura do tabuleiro. */
export const FRAME_EDGE = 0.012;

/** O desenho de uma casa de 10 por 10: a peça tem 9,3, e o vão entre duas é sempre 0,7. */
export const tilePath = (x: number, y: number): string =>
  `M${x + 1.85} ${y + 0.35}h6.3a1.5 1.5 0 0 1 1.5 1.5v6.3a1.5 1.5 0 0 1 -1.5 1.5h-6.3a1.5 1.5 0 0 1 -1.5 -1.5v-6.3a1.5 1.5 0 0 1 1.5 -1.5z`;

/**
 * As casas de um tabuleiro, em um desenho só, para o vão ser igual em toda parte. Não ocupa altura: o conteúdo das casas
 * vem depois, por cima.
 */
@Component({
  selector: 'mv-tiles',
  template: `
    <svg [attr.viewBox]="viewBox()" aria-hidden="true">
      @for (joint of joints(); track $index) {
        <path class="joint" [attr.d]="joint.path" [attr.fill]="joint.fill" />
      }
      @for (tile of tiles(); track $index) {
        <path [attr.d]="tile.path" [attr.fill]="tile.fill" />
      }
      <path class="divider" [attr.d]="dividers()" />
      @for (ring of rings(); track ring.cell) {
        <rect
          class="ring"
          width="8.3"
          height="8.3"
          rx="1.1"
          [attr.x]="x(ring.cell) + 0.85"
          [attr.y]="y(ring.cell) + 0.85"
          [attr.stroke]="ring.color"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      height: 0;
      pointer-events: none;
    }

    /* Largura pelo mínimo: assim o desenho não alarga um tabuleiro que se mede pelas casas. */
    svg {
      display: block;
      width: 0;
      min-width: 100%;
    }

    .joint {
      opacity: 0.6;
    }

    .divider {
      stroke: var(--shy-neutral-400);
      stroke-width: 0.5;
      stroke-linecap: round;
    }

    .ring {
      fill: none;
      stroke-width: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tiles {
  readonly columns = input.required<number>();
  /** A cor de cada casa. */
  readonly fills = input.required<readonly string[]>();
  /** A região de cada casa: entre duas da mesma, o vão ganha a cor delas. */
  readonly regions = input<readonly number[]>([]);
  /** Colunas e linhas de cada bloco. Uma linha no meio do vão separa os blocos. */
  readonly block = input<readonly [number, number] | null>(null);
  readonly rings = input<readonly { readonly cell: number; readonly color: string }[]>([]);
  /** Só para os anéis, sem casas: quantas linhas o tabuleiro tem. */
  readonly rows = input<number>();
  private readonly height = computed(
    () => (this.rows() ?? Math.ceil(this.fills().length / this.columns())) * 10,
  );
  protected readonly viewBox = computed(() => `0 0 ${this.columns() * 10} ${this.height()}`);
  protected readonly tiles = computed(() =>
    this.fills().map((fill, cell) => ({ fill, path: tilePath(this.x(cell), this.y(cell)) })),
  );
  /** Um desenho por região: a transparência é dele inteiro, e nada se soma onde dois pedaços se cruzam. */
  protected readonly joints = computed(() => {
    const [columns, regions] = [this.columns(), this.regions()];
    return [...new Set(regions)].map((region) => {
      const cells = [...regions.keys()].filter((cell) => regions[cell] === region);
      const paths = cells.map((cell) => {
        const [x, y] = [this.x(cell), this.y(cell)];
        const isRight = (cell + 1) % columns > 0 && regions[cell + 1] === region;
        const isDown = regions[cell + columns] === region;
        const isWhole = isRight && isDown && regions[cell + columns + 1] === region;
        return [
          isRight ? `M${x + 5} ${y + 0.35}h10v9.3h-10z` : '',
          isDown ? `M${x + 0.35} ${y + 5}h9.3v10h-9.3z` : '',
          isWhole ? `M${x + 9} ${y + 9}h2v2h-2z` : '',
        ].join('');
      });
      return { fill: this.fills()[cells[0]!]!, path: paths.join('') };
    });
  });
  protected readonly dividers = computed(() => {
    const block = this.block();
    if (!block) return '';
    const [width, height] = [this.columns() * 10, this.height()];
    let path = '';
    for (let x = block[0] * 10; x < width; x += block[0] * 10) path += `M${x} 1V${height - 1}`;
    for (let y = block[1] * 10; y < height; y += block[1] * 10) path += `M1 ${y}H${width - 1}`;
    return path;
  });

  protected x(cell: number): number {
    return (cell % this.columns()) * 10;
  }

  protected y(cell: number): number {
    return Math.floor(cell / this.columns()) * 10;
  }
}
