import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Die, I18n, LudoBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import { LUDO, type LudoView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-ludo-pad',
  imports: [Countdown, Die, LudoBoard, PlayerChip, ButtonComponent],
  templateUrl: './ludo-pad.html',
  styleUrl: './ludo-pad.scss',
  host: { '[class.beside]': '!!table()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LudoPad {
  readonly game = input.required<LudoView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly rollMove = LUDO.roll;
  protected readonly table = computed(() =>
    this.game().tables.find(({ seats }) => seats.some(({ playerId }) => playerId === this.you())),
  );
  protected readonly turnId = computed(() => {
    const table = this.table();
    return table ? table.seats[table.turn]!.playerId : '';
  });
  protected readonly isYourTurn = computed(
    () => this.table()?.phase !== 'over' && this.turnId() === this.you(),
  );
  protected readonly place = computed(() => {
    const table = this.table();
    return table?.places?.findIndex((seat) => table.seats[seat]!.playerId === this.you()) ?? 0;
  });
  /** As peças que podem andar, da mais avançada para a mais atrasada. */
  protected readonly choices = computed(() => {
    const table = this.table();
    if (!table || table.phase !== 'moving' || !this.isYourTurn()) return [];
    const { tokens } = table.seats[table.turn]!;
    return [...table.options]
      .sort((a, b) => tokens[b]! - tokens[a]!)
      .map((token) => ({ token, isHome: tokens[token]! < 0 }));
  });

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.table()!.step, option });
  }
}
