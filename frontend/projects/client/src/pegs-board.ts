import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { PEGS, PEG_CELLS } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { resetOn } from './reset-on';

const SPOTS = PEG_CELLS.map((cell) => ({
  cell,
  x: (cell % PEGS.side) * 10 + 5,
  y: Math.floor(cell / PEGS.side) * 10 + 5,
}));

/** O tabuleiro do Resta Um, na largura de quem o usa. Um toque escolhe o pino e outro, para onde ele pula. */
@Component({
  selector: 'mv-pegs-board',
  template: `
    <svg viewBox="0 0 70 70" aria-hidden="true">
      <rect width="70" height="70" rx="3" fill="var(--muvuki-frame)" />
      <path
        d="M24 1H46Q49 1 49 4V18Q49 21 52 21H66Q69 21 69 24V46Q69 49 66 49H52Q49 49 49 52V66Q49 69 46 69H24Q21 69 21 66V52Q21 49 18 49H4Q1 49 1 46V24Q1 21 4 21H18Q21 21 21 18V4Q21 1 24 1Z"
        fill="var(--muvuki-wood)"
      />
      @for (spot of spots; track spot.cell) {
        <circle [attr.cx]="spot.x" [attr.cy]="spot.y" r="2.4" fill="var(--muvuki-wood-dark)" />
      }
      @for (peg of pegs(); track peg.cell) {
        <circle
          class="peg"
          [attr.cx]="peg.x"
          [attr.cy]="peg.y"
          r="4"
          [attr.fill]="color()"
          stroke="var(--muvuki-outline)"
          stroke-width="0.6"
        />
        <circle
          [attr.cx]="peg.x"
          [attr.cy]="peg.y"
          r="2.1"
          fill="none"
          stroke="var(--muvuki-outline)"
          stroke-opacity="0.45"
          stroke-width="0.5"
        />
        @if (chosen() === peg.cell) {
          <circle
            [attr.cx]="peg.x"
            [attr.cy]="peg.y"
            r="4.6"
            fill="none"
            stroke="#ffffff"
            stroke-width="1.2"
          />
        }
      }
      @for (target of targets(); track target.cell) {
        <circle class="target" [attr.cx]="target.x" [attr.cy]="target.y" r="3" />
      }
    </svg>
    @for (spot of buttons(); track spot.cell) {
      <button
        type="button"
        [attr.aria-label]="i18n.text().pegSpot(spot.cell + 1)"
        [attr.aria-pressed]="chosen() === spot.cell"
        [style.left.%]="((spot.x - 5) / 70) * 100"
        [style.top.%]="((spot.y - 5) / 70) * 100"
        (click)="touch(spot.cell)"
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
    .target {
      fill: var(--muvuki-accent-400);
      stroke: var(--muvuki-outline);
      stroke-width: 0.6;
    }
    button {
      position: absolute;
      width: 14.28%;
      height: 14.28%;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      color: inherit;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PegsBoard {
  readonly cells = input.required<readonly number[]>();
  /** Os pulos de quem joga. Vazia: só para olhar. */
  readonly steps = input<readonly number[]>([]);
  readonly color = input('var(--muvuki-ink-3)');
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly spots = SPOTS;
  protected readonly chosen = resetOn<number | null>(this.cells, () => null);
  protected readonly pegs = computed(() => SPOTS.filter(({ cell }) => this.cells().includes(cell)));
  private readonly jumps = computed(() =>
    this.steps().map((step, option) => ({ option, from: Math.floor(step / 49), to: step % 49 })),
  );
  protected readonly targets = computed(() => {
    const cells = this.jumps()
      .filter(({ from }) => from === this.chosen())
      .map(({ to }) => to);
    return SPOTS.filter(({ cell }) => cells.includes(cell));
  });
  protected readonly buttons = computed(() => {
    const cells = new Set(this.jumps().map(({ from }) => from));
    for (const { cell } of this.targets()) cells.add(cell);
    return SPOTS.filter(({ cell }) => cells.has(cell));
  });

  protected touch(cell: number): void {
    const jump = this.jumps().find(({ from, to }) => to === cell && from === this.chosen());
    if (jump) this.pick.emit(jump.option);
    else this.chosen.set(cell);
  }
}
