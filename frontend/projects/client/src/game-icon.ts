import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Vote } from '@muvuki/shared';
import { SpecialIcon } from './special-icon';

/** Miniatura do jogo, ao lado do nome. O lado é `--muvuki-icon-size`: sem ela, o de uma linha de texto. */
@Component({
  selector: 'mv-game-icon',
  imports: [SpecialIcon],
  template: `
    @let id = game();
    @if (id === 'random' || id === 'tournament') {
      <mv-special-icon [kind]="id" />
    } @else {
      <img alt="" [src]="'games/' + id + '.svg'" />
    }
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }

    img {
      display: block;
      width: var(--muvuki-icon-size, calc(var(--shy-responsive-unit) * 16));
      height: var(--muvuki-icon-size, calc(var(--shy-responsive-unit) * 16));
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameIcon {
  readonly game = input.required<Vote>();
}
