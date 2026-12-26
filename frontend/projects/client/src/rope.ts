import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Corda do Cabo de Guerra: o nó anda para o lado do time que puxa mais. */
@Component({
  selector: 'mv-rope',
  template: `
    <span
      class="pull"
      [class.lime]="value() > 0"
      [style.left]="left()"
      [style.width]="width()"
    ></span>
    <span class="center"></span>
    <span class="knot" [style.left]="knot()"></span>
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
      height: calc(var(--shy-responsive-unit) * 10);
      background-color: var(--shy-neutral-800);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
    }

    .pull,
    .center,
    .knot {
      position: absolute;
    }

    .pull {
      top: 0;
      bottom: 0;
      background-color: var(--muvuki-team-0);
      transition-property: left, width;
      transition-duration: 250ms;
    }

    .lime {
      background-color: var(--muvuki-team-1);
    }

    .center {
      top: 0;
      bottom: 0;
      left: 50%;
      width: calc(var(--shy-responsive-unit) * 1);
      background-color: var(--shy-neutral-400);
    }

    .knot {
      top: calc(var(--shy-responsive-unit) * -2);
      bottom: calc(var(--shy-responsive-unit) * -2);
      width: calc(var(--shy-responsive-unit) * 6);
      margin-left: calc(var(--shy-responsive-unit) * -3);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 3);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 3);
      background-color: white;
      transition-property: left;
      transition-duration: 250ms;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rope {
  /** De -100 a 100. */
  readonly value = input.required<number>();
  /** As pontas ficam um pouco para dentro, para o nó não sair da barra. */
  private readonly position = computed(() => 50 + this.value() * 0.47);
  protected readonly knot = computed(() => `${this.position()}%`);
  protected readonly left = computed(() => `${Math.min(50, this.position())}%`);
  protected readonly width = computed(() => `${Math.abs(this.position() - 50)}%`);
}
