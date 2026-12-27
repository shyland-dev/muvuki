import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, WordGroups, resetOn } from '@muvuki/client';
import { type GroupsView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-groups-pad',
  imports: [ButtonComponent, Countdown, PlayerChip, WordGroups],
  templateUrl: './groups-pad.html',
  styleUrl: './groups-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupsPad {
  readonly game = input.required<GroupsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly board = computed(() =>
    this.game().boards.find((board) => board.playerId === this.you()),
  );
  protected readonly isPlaying = computed(
    () => this.game().phase === 'playing' && this.board()!.found < 4 && this.board()!.lives > 0,
  );
  protected readonly left = computed(() => {
    const found = this.game().yourFound.flatMap(({ cells }) => cells);
    return this.game().words.flatMap((word, cell) =>
      found.includes(cell) ? [] : [{ word, cell }],
    );
  });
  /** Continua depois de um erro, para trocar só uma palavra. */
  protected readonly chosen = resetOn<readonly number[]>(
    () => `${this.game().round}-${this.game().yourFound.length}`,
    () => [],
  );

  protected toggle(cell: number): void {
    if (this.chosen().includes(cell))
      this.chosen.update((cells) => cells.filter((item) => item !== cell));
    else if (this.chosen().length < 4) this.chosen.update((cells) => [...cells, cell]);
  }

  protected check(): void {
    this.socket.act({ type: 'cells', round: this.game().round, values: this.chosen() });
  }
}
