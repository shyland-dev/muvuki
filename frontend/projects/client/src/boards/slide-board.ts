import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { I18n } from '../i18n/i18n';

/** As peças do Deslize, na largura de quem o usa. As que já estão no lugar mudam de cor. */
@Component({
  selector: 'mv-slide-board',
  template: `
    @for (row of rows(); track $index; let y = $index) {
      <div class="row">
        @for (tile of row; track $index; let x = $index) {
          <button
            type="button"
            [class.hole]="!tile.value"
            [class.placed]="tile.isPlaced"
            [class.moved]="tile.index === lastHole()"
            [disabled]="!playable() || !tile.value"
            [attr.aria-label]="tile.value || i18n.text().queensCell(y + 1, x + 1)"
            (click)="pick.emit(tile.index)"
          >
            @if (tile.value) {
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="1" y="1" width="22" height="22" rx="4" />
                <text x="12" y="16.5" text-anchor="middle" font-size="12">{{ tile.value }}</text>
              </svg>
            }
          </button>
        }
      </div>
    }
  `,
  host: { '[style.--muvuki-from-x]': 'from().x', '[style.--muvuki-from-y]': 'from().y' },
  styles: `
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      padding-top: 1.5%;
      padding-right: 1.5%;
      padding-bottom: 1.5%;
      padding-left: 1.5%;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 4);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 4);
      background-color: #1c1220;
    }
    .row {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }
    button {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      height: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 100%;
      padding-left: 0;
      border-top-width: 0;
      border-right-width: 0;
      border-bottom-width: 0;
      border-left-width: 0;
      background-color: transparent;
    }
    button:not(:disabled) {
      cursor: pointer;
    }
    svg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
    }
    rect {
      fill: #ffd65c;
    }
    .placed rect {
      fill: var(--muvuki-accent-400);
    }
    text {
      fill: #1c1220;
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlideBoard {
  readonly size = input.required<number>();
  readonly tiles = input.required<readonly number[]>();
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  private readonly hole = computed(() => this.tiles().indexOf(0));
  /** Onde estava o buraco antes do lance: a peça que está ali agora acabou de chegar. */
  protected readonly lastHole = linkedSignal<number, number>({
    source: this.hole,
    computation: (_, previous) => previous?.source ?? -1,
  });
  /** De que lado ela veio: do lado em que o buraco ficou. */
  protected readonly from = computed(() => {
    const [size, hole, last] = [this.size(), this.hole(), this.lastHole()];
    const side = (now: number, before: number) => `${Math.sign(now - before) * 100}%`;
    return {
      x: side(hole % size, last % size),
      y: side(Math.floor(hole / size), Math.floor(last / size)),
    };
  });
  protected readonly i18n = inject(I18n);
  protected readonly rows = computed(() => {
    const [size, tiles] = [this.size(), this.tiles()];
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const index = y * size + x;
        return { index, value: tiles[index]!, isPlaced: tiles[index] === index + 1 };
      }),
    );
  });
}
