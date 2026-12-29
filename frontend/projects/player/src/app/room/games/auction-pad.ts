import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn } from '@muvuki/client';
import { AUCTION, type AuctionView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-auction-pad',
  imports: [ButtonComponent, Countdown, PlayerChip],
  templateUrl: './auction-pad.html',
  styleUrl: './auction-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuctionPad {
  readonly game = input.required<AuctionView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly changes = [-25, -AUCTION.step, AUCTION.step, 25];
  protected readonly money = computed(
    () => this.game().purses.find(({ playerId }) => playerId === this.you())?.money ?? 0,
  );
  protected readonly bid = resetOn(
    () => this.game().round,
    () => 0,
  );

  /** Trocando um lance já enviado. */
  protected readonly editing = resetOn(
    () => this.game().round,
    () => false,
  );

  protected change(amount: number): void {
    this.bid.update((bid) => Math.min(this.money(), Math.max(0, bid + amount)));
  }

  /** O tempo acaba com um lance montado e não enviado. */
  protected sendUnsent(): void {
    const isOpen = this.game().yourBid === null || this.editing();
    if (this.bid() && isOpen && !this.game().result) this.send();
  }

  protected send(): void {
    this.socket.act({ type: 'choose', round: this.game().round, option: this.bid() });
    this.editing.set(false);
  }
}
