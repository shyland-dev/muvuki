import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { TREASURE, type TreasureView } from '@muvuki/shared';
import { CELL_BOARD } from './boards/board-styles';
import { Tiles } from './boards/tiles';
import { Chest } from './chest';
import { Glyph } from './glyph';
import { I18n } from './i18n/i18n';
import { TerrainIcon } from './terrain-icon';

/** Símbolos dos três marcos da ilha: estrela, lua e coração. */
export const LANDMARKS = [3, 5, 4] as const;

/** Mapa da Caça ao Tesouro. Com `playable`, cada casa de terra é um botão. */
@Component({
  selector: 'mv-island',
  imports: [Chest, Glyph, TerrainIcon, Tiles],
  template: `
    <mv-tiles class="rings" [columns]="columns" [fills]="[]" [rows]="rows" [rings]="rings()" />
    <div class="cells">
      @for (cell of cells(); track $index) {
        <button
          type="button"
          [class.yours]="yours() === $index"
          [disabled]="!playable() || cell.isClosed"
          [attr.aria-label]="i18n.text().conquestCell(row($index), ($index % columns) + 1)"
          (click)="pick.emit($index)"
        >
          <mv-terrain [terrain]="cell.terrain" />
          <span class="over">
            @if (game().treasure === $index) {
              <mv-chest open />
            } @else if (cell.isDug) {
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="8" fill="#5b3044" />
                <path
                  d="M6 6L14 14M14 6L6 14"
                  stroke="white"
                  stroke-width="2.5"
                  stroke-linecap="round"
                />
              </svg>
            } @else if (cell.votes) {
              <strong>{{ cell.votes }}</strong>
            } @else if (cell.landmark >= 0) {
              <span class="mark"><mv-glyph [symbol]="landmarks[cell.landmark]!" /></span>
            }
          </span>
        </button>
      }
    </div>
  `,
  styles: `
    ${CELL_BOARD}
    :host {
      --muvuki-chest-size: calc(var(--muvuki-cell-size) * 0.9);
      --muvuki-glyph-size: calc(var(--muvuki-cell-size) * 0.55);
    }
    .cells {
      grid-template-columns: repeat(8, var(--muvuki-cell-size));
    }
    /* Por cima dos terrenos. */
    .rings {
      position: relative;
      z-index: 1;
    }
    /* No Chromium 68, um botão não aceita ser grid: quem centraliza é o span. */
    .over {
      display: grid;
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      align-items: center;
      justify-items: center;
    }
    svg {
      position: relative;
      width: 80%;
      height: 80%;
    }
    strong,
    .mark {
      display: grid;
      position: relative;
      align-items: center;
      justify-items: center;
      width: 78%;
      height: 78%;
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
      background-color: var(--muvuki-outline);
    }
    strong {
      color: var(--muvuki-accent-400);
      font-size: calc(var(--muvuki-cell-size) * 0.5);
      line-height: 1;
    }
    mv-chest {
      position: relative;
      animation-name: muvuki-pop;
      animation-duration: 700ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IslandMap {
  readonly game = input.required<TreasureView>();
  readonly yours = input<number | null>(null);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly landmarks = LANDMARKS;
  protected readonly columns = TREASURE.columns;
  protected readonly rows = TREASURE.rows;
  protected readonly row = (cell: number) => Math.floor(cell / TREASURE.columns) + 1;
  /** O seu voto em verde-limão, e os dos outros em branco. */
  protected readonly rings = computed(() =>
    this.cells().flatMap(({ votes }, cell) =>
      cell === this.yours()
        ? [{ cell, color: 'var(--muvuki-accent-400)' }]
        : votes
          ? [{ cell, color: 'white' }]
          : [],
    ),
  );
  protected readonly cells = computed(() => {
    const { terrain, landmarks, dug, votes } = this.game();
    return terrain.map((kind, cell) => ({
      terrain: kind,
      landmark: landmarks.indexOf(cell),
      isDug: dug.includes(cell),
      isClosed: kind === TREASURE.lake || dug.includes(cell),
      votes: votes.filter((vote) => vote.cell === cell).length,
    }));
  });
}
