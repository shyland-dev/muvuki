import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BossFace, ColorPads, Countdown, I18n, Ink, Meter, RoomSocket } from '@muvuki/client';
import type { BossView } from '@muvuki/shared';
import { QuickChallengePad } from './quick-challenge';

@Component({
  selector: 'app-boss-pad',
  imports: [BossFace, ColorPads, Countdown, Ink, Meter, QuickChallengePad],
  templateUrl: './boss-pad.html',
  styleUrl: './boss-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BossPad {
  readonly game = input.required<BossView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly defended = computed(() => this.game().defended.includes(this.you()));
  protected readonly fighter = computed(() =>
    this.game().fighters.find((fighter) => fighter.playerId === this.you()),
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
