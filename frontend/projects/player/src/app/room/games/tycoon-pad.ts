import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, TycoonCity } from '@muvuki/client';
import { TYCOON, type TycoonView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-tycoon-pad',
  imports: [ButtonComponent, TycoonCity, Countdown, PlayerChip],
  templateUrl: './tycoon-pad.html',
  styleUrl: './tycoon-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TycoonPad {
  readonly game = input.required<TycoonView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  /** Para onde leva cada um dos dois números. */
  protected readonly choices = computed(() => {
    const { cells, frames, yourSteps } = this.game();
    const place = frames[0]!.find(({ playerId }) => playerId === this.you())?.cell ?? 0;
    return yourSteps.map((steps) => {
      const cell = cells[(place + steps) % cells.length]!;
      return { steps, cell, rent: Math.round(cell.price * TYCOON.rent * cell.level) };
    });
  });
  protected readonly values = TYCOON;
  protected readonly isBuilding = computed(() => {
    const { yourOffer, cells } = this.game();
    return !!yourOffer && cells[yourOffer.cell]!.owner !== null;
  });
  protected readonly yourLots = computed(
    () => this.game().cells.filter(({ owner }) => owner === this.you()).length,
  );
  protected readonly rank = computed(
    () => this.game().fortunes.findIndex(({ playerId }) => playerId === this.you()) + 1,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
