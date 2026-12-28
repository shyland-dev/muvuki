import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  ConfirmTap,
  Countdown,
  I18n,
  PlayerChip,
  PokerTable,
  RoomSocket,
  SuitCardFace,
} from '@muvuki/client';
import { POKER, type PokerView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-poker-pad',
  imports: [Countdown, PlayerChip, PokerTable, SuitCardFace, ButtonComponent],
  templateUrl: './poker-pad.html',
  styleUrl: './poker-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokerPad {
  readonly game = input.required<PokerView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly moves = POKER;
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );

  protected readonly confirm = new ConfirmTap();

  /** Correr e apostar tudo pedem dois toques. */
  protected risk(option: number): void {
    if (this.confirm.tap(`${this.game().step}-${option}`)) this.choose(option);
  }

  protected isArmed(option: number): boolean {
    return this.confirm.armed() === `${this.game().step}-${option}`;
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
