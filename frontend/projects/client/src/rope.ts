import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Corda do Cabo de Guerra: o nó anda para o lado do time que puxa mais. */
@Component({
  selector: 'mv-rope',
  template: `
    <span class="pull" [class.lime]="value() > 0" [style.transform]="stretch()"></span>
    <span class="center"></span>
    <span class="slide" [style.transform]="slide()"><span class="knot"></span></span>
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
      left: 50%;
      width: 50%;
      transform-origin: left;
      transition-property: transform;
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
      right: 0;
      margin-right: calc(var(--shy-responsive-unit) * -3);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 3);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 3);
      background-color: white;
    }

    .slide {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      transition-property: transform;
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
  /** O nó fica na ponta direita e vem de fora pela esquerda: pela direita, a página ganharia rolagem. */
  protected readonly slide = computed(() => `translateX(${this.position() - 100}%)`);
  /** Do meio para um dos lados: escala negativa vira a barra para a esquerda. */
  protected readonly stretch = computed(() => `scaleX(${(this.position() - 50) / 50})`);
}
