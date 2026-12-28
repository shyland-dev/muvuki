import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from './i18n/i18n';

/** Carta ilustrada do Mil Histórias, na largura de quem a usa. Os desenhos saem de `tools/tale-cards.mjs`. */
@Component({
  selector: 'mv-tale-card',
  template: `<img [alt]="label()" [src]="'tales/' + card() + '.svg'" />`,
  styles: `
    :host {
      display: block;
    }

    img {
      display: block;
      width: 100%;
      border-top-left-radius: 7%;
      border-top-right-radius: 7%;
      border-bottom-right-radius: 7%;
      border-bottom-left-radius: 7%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaleCard {
  readonly card = input.required<number>();
  private readonly i18n = inject(I18n);
  protected readonly label = computed(() => this.i18n.text().taleCard(this.card() + 1));
}
