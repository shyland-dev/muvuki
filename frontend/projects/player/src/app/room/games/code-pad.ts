import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  CODE_COLORS,
  CodeRow,
  Countdown,
  Glyph,
  I18n,
  PlayerChip,
  RoomSocket,
  resetOn,
} from '@muvuki/client';
import type { CodeView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-code-pad',
  imports: [ButtonComponent, CodeRow, Countdown, Glyph, PlayerChip],
  templateUrl: './code-pad.html',
  styleUrl: './code-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodePad {
  readonly game = input.required<CodeView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly colors = CODE_COLORS;
  protected readonly symbols = computed(() => [...Array(this.game().symbols).keys()]);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you()),
  );
  protected readonly isPlaying = computed(
    () =>
      this.game().phase === 'playing' &&
      this.board()?.timeMs === null &&
      this.game().yourTries.length < this.game().total,
  );
  /** A tentativa que está sendo montada. */
  protected readonly draft = resetOn<readonly (number | null)[]>(
    () => `${this.game().round}-${this.game().yourTries.length}`,
    () => Array(this.game().size).fill(null),
  );
  protected readonly isFull = computed(() => !this.draft().includes(null));

  /** Entra na primeira casa vazia. */
  protected add(symbol: number): void {
    const slot = this.draft().indexOf(null);
    if (slot >= 0) this.put(slot, symbol);
  }

  protected put(slot: number, symbol: number | null): void {
    this.draft.update((draft) => draft.map((value, index) => (index === slot ? symbol : value)));
  }

  /** Parte da última tentativa, para mudar só um ou dois símbolos. */
  protected repeat(): void {
    this.draft.set(this.game().yourTries.at(-1)!.values);
  }

  protected send(): void {
    const values = this.draft().filter((value) => value !== null);
    if (this.isFull()) this.socket.act({ type: 'cells', round: this.game().round, values });
  }
}
