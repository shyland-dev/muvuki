import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, SuitCardFace, halfText } from '@muvuki/client';
import type { BlackjackView, SevenHalfView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-blackjack-pad',
  imports: [ButtonComponent, Countdown, PlayerChip, SuitCardFace],
  templateUrl: './blackjack-pad.html',
  styleUrl: './blackjack-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlackjackPad {
  readonly game = input.required<BlackjackView | SevenHalfView>();
  protected readonly halfText = halfText;
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly hand = computed(() =>
    [...this.game().hands].find((hand) => hand.playerId === this.you())!,
  );

  protected hit(): void {
    this.socket.actOnce({ type: 'hit' });
  }

  protected stand(): void {
    this.socket.act({ type: 'stand' });
  }
}
