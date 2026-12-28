import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { EscapeLock } from '@muvuki/shared';
import { Glyph } from './glyph';

/** Um valor de um cadeado da Fuga: algarismo, símbolo ou número da porta. */
@Component({
  selector: 'mv-combo-value',
  imports: [Glyph],
  template: `
    @let lock = this.lock();
    @if (value() === undefined) {
      _
    } @else if (lock.kind === 'order') {
      <mv-glyph [symbol]="lock.symbols[value()!]!" />
    } @else {
      {{ lock.kind === 'doors' ? value()! + 1 : value() }}
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComboValue {
  readonly lock = input.required<EscapeLock>();
  readonly value = input.required<number | undefined>();
}
