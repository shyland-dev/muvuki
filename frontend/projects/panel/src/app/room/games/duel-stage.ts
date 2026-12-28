import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, Meter, PlayerChip } from '@muvuki/client';
import { type DuelView } from '@muvuki/shared';

@Component({
  selector: 'app-duel-stage',
  imports: [Countdown, Meter, PlayerChip],
  templateUrl: './duel-stage.html',
  styleUrl: './duel-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DuelStage {
  readonly game = input.required<DuelView>();
  protected readonly i18n = inject(I18n);
  protected readonly seats = [0, 1] as const;

  protected bettors(seat: number): string[] {
    return this.game()
      .bets.filter((bet) => bet.on === seat)
      .map((bet) => bet.playerId);
  }
}
