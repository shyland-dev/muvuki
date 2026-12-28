import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { CardMove } from '@muvuki/shared';
import { ColorCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';

/** Uma jogada da Última Carta, em uma linha. */
@Component({
  selector: 'mv-card-move',
  imports: [ColorCardFace, PlayerChip],
  template: `
    @let t = i18n.text();
    <mv-player [playerId]="move().playerId" />
    @if (move().card; as card) {
      {{ t.played }} <mv-color-card [card]="card" />
      @if (move().victimId; as victim) {
        · <mv-player [playerId]="victim" />
        {{ move().cards ? t.drawsAndSkips(move().cards) : t.skips }}
      }
    } @else {
      {{ t.drewCard }}
    }
  `,
  styles: `
    :host {
      --muvuki-card-width: calc(var(--shy-responsive-unit) * 11);

      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardMoveLine {
  readonly move = input.required<CardMove>();
  protected readonly i18n = inject(I18n);
}
