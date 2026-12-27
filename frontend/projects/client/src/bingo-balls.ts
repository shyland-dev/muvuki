import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BINGO_COLORS } from './bingo-card';

const PREVIOUS = 4;
const PER_COLUMN = 15;

/** A bola da vez, grande, e as anteriores. O lado é `--muvuki-ball-size`. */
@Component({
  selector: 'mv-bingo-balls',
  template: `
    @for (ball of balls(); track ball.number) {
      <span class="ball" [class.first]="$first" [style.background-color]="ball.color">
        <small>{{ ball.letter }}</small>
        <strong>{{ ball.number }}</strong>
      </span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-auto-flow: column;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 5);
      justify-content: center;
      min-height: var(--muvuki-ball-size);
    }
    .ball {
      display: grid;
      align-content: center;
      width: calc(var(--muvuki-ball-size) * 0.5);
      height: calc(var(--muvuki-ball-size) * 0.5);
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
      box-shadow: inset 0 0 0 calc(var(--muvuki-ball-size) * 0.05) rgba(255, 255, 255, 0.45);
      color: #ffffff;
      font-size: calc(var(--muvuki-ball-size) * 0.22);
      line-height: 1;
      text-align: center;
      opacity: 0.75;
    }
    small {
      display: none;
    }
    .first {
      width: var(--muvuki-ball-size);
      height: var(--muvuki-ball-size);
      font-size: calc(var(--muvuki-ball-size) * 0.42);
      opacity: 1;
      animation-name: muvuki-pop;
      animation-duration: 350ms;
    }
    .first small {
      display: block;
      font-size: calc(var(--muvuki-ball-size) * 0.2);
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BingoBalls {
  readonly drawn = input.required<readonly number[]>();
  protected readonly balls = computed(() =>
    this.drawn()
      .slice(-1 - PREVIOUS)
      .reverse()
      .map((number) => {
        const column = Math.floor((number - 1) / PER_COLUMN);
        return { number, letter: 'BINGO'[column], color: BINGO_COLORS[column] };
      }),
  );
}
