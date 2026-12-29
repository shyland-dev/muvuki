import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  ConfirmTap,
  Countdown,
  I18n,
  PlayerChip,
  RoomSocket,
  SuitCardFace,
  TrucoTableView,
} from '@muvuki/client';
import { TRUCO, type TrucoView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-truco-pad',
  imports: [Countdown, PlayerChip, SuitCardFace, TrucoTableView, ButtonComponent],
  templateUrl: './truco-pad.html',
  styleUrl: './truco-pad.scss',
  host: { '[class.beside]': '!!table()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrucoPad {
  readonly game = input.required<TrucoView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly moves = TRUCO;
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly table = computed(() =>
    this.game().tables.find(({ seats }) => seats.includes(this.you())),
  );
  protected readonly team = computed(() => (this.table()!.seats.indexOf(this.you()) % 2 ? 1 : 0));
  protected readonly isYourTurn = computed(() => this.table()?.turn === this.you());
  /** A sua dupla responde ao pedido ou decide a mão de onze. */
  protected readonly isAnswering = computed(() => this.table()?.waiting === this.team());

  protected readonly confirm = new ConfirmTap();

  protected run(): void {
    if (this.confirm.tap('run')) this.choose(TRUCO.run);
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.table()!.step, option });
  }
}
