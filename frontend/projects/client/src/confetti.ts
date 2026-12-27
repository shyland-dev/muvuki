import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EffectsMode } from './effects-mode';

/** Chuva de confete de uma vitória. Só `transform` e `opacity`, leves para as TVs antigas. */
@Component({
  selector: 'mv-confetti',
  template: `
    @for (piece of effects.isLight() ? [] : pieces; track $index) {
      <span
        [style.left.%]="piece.left"
        [style.animation-delay.ms]="piece.delay"
        [style.animation-duration.ms]="piece.duration"
        [style.background-color]="'var(--muvuki-player-' + piece.color + ')'"
      ></span>
    }
  `,
  styles: `
    :host {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 1;
      overflow-x: hidden;
      overflow-y: hidden;
      pointer-events: none;
    }

    span {
      position: absolute;
      top: 0;
      width: calc(var(--shy-responsive-unit) * 5);
      height: calc(var(--shy-responsive-unit) * 8);
      animation-name: fall;
      animation-timing-function: linear;
      animation-fill-mode: both;
    }

    @keyframes fall {
      from {
        opacity: 1;
        transform: translateY(calc(var(--shy-responsive-unit) * -10)) rotate(0deg);
      }
      80% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translateY(calc(var(--shy-dynamic-height-unit) * 100)) rotate(700deg);
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Confetti {
  protected readonly effects = inject(EffectsMode);
  protected readonly pieces = Array.from({ length: 36 }, (_, index) => ({
    left: Math.random() * 98,
    delay: Math.random() * 1_200,
    duration: 2_200 + Math.random() * 1_800,
    color: (index % 8) + 1,
  }));
}
