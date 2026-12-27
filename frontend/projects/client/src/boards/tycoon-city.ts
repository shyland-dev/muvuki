import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { TYCOON, type TycoonView } from '@muvuki/shared';
import { I18n } from '../i18n/i18n';
import { PlayerChip } from '../player-chip';
import { RoomSocket } from '../room-socket';
import { move, playFrames, sideBySide } from './frames';

/** Cidade do Magnata, com o que acontece nela no meio. Com `compact`, no tamanho de um celular. */
@Component({
  selector: 'mv-tycoon-city',
  imports: [PlayerChip],
  templateUrl: './tycoon-city.html',
  styleUrl: './tycoon-city.scss',
  host: { '[class.compact]': 'compact()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TycoonCity {
  readonly game = input.required<TycoonView>();
  readonly compact = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly frame = playFrames(this.game, 350);
  protected readonly isCrowded = computed(() => this.game().players.length > 6);
  /** A cidade é a borda de uma grade de 7 por 5, no sentido do relógio. */
  protected readonly places = Array.from({ length: TYCOON.cells }, (_, cell) => {
    if (cell < 7) return { row: 0, column: cell };
    if (cell < 11) return { row: cell - 6, column: 6 };
    if (cell < 17) return { row: 4, column: 16 - cell };
    return { row: 20 - cell, column: 0 };
  });
  protected readonly cells = computed(() =>
    this.game().cells.map((cell) => {
      const owner = this.socket.room()?.players.find(({ id }) => id === cell.owner);
      return {
        ...cell,
        color: cell.owner ? `var(--muvuki-player-${owner?.color ?? 0})` : null,
        rent: Math.round(cell.price * TYCOON.rent * cell.level),
        houses: Array.from({ length: cell.level }, (_, index) => index),
      };
    }),
  );
  protected readonly prizes = {
    start: `+${TYCOON.salary}`,
    gift: `+${TYCOON.gift}`,
    tax: `-${TYCOON.tax}`,
    lot: '',
  };
  protected readonly tokens = computed(() =>
    sideBySide(this.game().frames[this.frame()]!, this.isCrowded() ? 4 : 3).map((token) => {
      const { row, column } = this.places[token.cell]!;
      return { ...token, place: move(column, row) };
    }),
  );
  /** Casa de quem está com este aparelho. */
  protected readonly yourCell = computed(() => {
    const you = this.socket.room()?.you;
    return this.tokens().find(({ playerId }) => playerId === you)?.cell;
  });
}
