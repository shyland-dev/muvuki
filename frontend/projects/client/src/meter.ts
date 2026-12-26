import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Barra de vida ou energia. A altura é `--muvuki-meter-size`, e a cor, `--muvuki-meter-color`. */
@Component({
  selector: 'mv-meter',
  template: `
    <span class="label">{{ label() }}</span>
    <span class="track"><span class="bar" [style.width]="width()"></span></span>
    <strong>{{ value() }}</strong>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 6);
      width: 100%;
    }

    .track,
    .bar {
      display: block;
      height: var(--muvuki-meter-size, calc(var(--shy-responsive-unit) * 8));
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
    }

    .track {
      background-color: var(--shy-neutral-800);
    }

    .bar {
      background-color: var(--muvuki-meter-color, var(--muvuki-accent-400));
      transition-property: width;
      transition-duration: 300ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Meter {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly max = input(100);
  protected readonly width = computed(() => `${(100 * this.value()) / this.max()}%`);
}
