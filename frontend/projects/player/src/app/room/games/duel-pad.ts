import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type DuelView } from '@muvuki/shared';
import { QuickChallengePad } from './quick-challenge';

@Component({
  selector: 'app-duel-pad',
  imports: [Countdown, PlayerChip, QuickChallengePad],
  templateUrl: './duel-pad.html',
  styleUrl: './duel-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DuelPad {
  readonly game = input.required<DuelView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly seats = [0, 1] as const;
  protected readonly seat = computed(() => this.game().duelists.indexOf(this.you()));

  protected bet(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
