import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, RoomSocket, SeaMap } from '@muvuki/client';
import { type FleetView, type Team } from '@muvuki/shared';

@Component({
  selector: 'app-fleet-pad',
  imports: [Countdown, SeaMap],
  templateUrl: './fleet-pad.html',
  styleUrl: './fleet-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FleetPad {
  readonly game = input.required<FleetView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly team = computed<Team>(() =>
    this.game().sides[1].includes(this.you()) ? 1 : 0,
  );
  protected readonly rival = computed<Team>(() => (this.team() ? 0 : 1));
  protected readonly aims = computed(() => this.game().aims.map(({ cell }) => cell));
  protected readonly yours = computed(() =>
    this.game()
      .aims.filter(({ playerId }) => playerId === this.you())
      .map(({ cell }) => cell),
  );
  protected readonly shotsLeft = computed(() => this.game().yourShots - this.yours().length);
  protected readonly isAiming = computed(
    () => this.game().phase === 'aiming' && this.shotsLeft() > 0,
  );

  protected aim(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
