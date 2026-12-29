import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ShirtView } from '@muvuki/shared';
import { Drawing } from './drawing';

const FABRICS = [
  '#ff4d6d',
  '#3d7bff',
  '#ffb02e',
  '#1fa971',
  '#8b4dff',
  '#ff7a2f',
  '#12a5b8',
  '#5a5f7a',
];

/** Camiseta estampada com um desenho e uma frase. O tamanho vem de `--muvuki-shirt`. */
@Component({
  selector: 'mv-shirt',
  imports: [Drawing],
  template: `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path
        [attr.fill]="fabric()"
        d="M35 4Q50 17 65 4L83 10 99 31 85 43 79 37V93Q79 97 75 97H25Q21 97 21 93V37L15 43 1 31 17 10Z"
      />
      <path class="collar" d="M35 4Q50 17 65 4" />
    </svg>
    <div class="print">
      <mv-drawing [strokes]="shirt().strokes" />
      <p>{{ shirt().text }}</p>
    </div>
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: var(--muvuki-shirt);
      height: var(--muvuki-shirt);
      margin-right: auto;
      margin-left: auto;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .collar {
      fill: none;
      stroke: rgba(0, 0, 0, 0.25);
      stroke-width: 2.5;
    }

    .print {
      position: absolute;
      top: 19%;
      left: 25%;
      width: 50%;
    }

    mv-drawing {
      display: block;
      width: 100%;
      height: calc(var(--muvuki-shirt) * 0.32);
    }

    p {
      margin-top: calc(var(--muvuki-shirt) * 0.015);
      margin-right: -7%;
      margin-bottom: 0;
      margin-left: -7%;
      color: var(--muvuki-on-player);
      font-size: calc(var(--muvuki-shirt) * 0.073);
      font-weight: 700;
      line-height: 1.15;
      text-align: center;
      word-break: break-word;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shirt {
  readonly shirt = input.required<Pick<ShirtView, 'strokes' | 'text' | 'fabric'>>();
  protected readonly fabric = computed(() => FABRICS[this.shirt().fabric % FABRICS.length]);
}
