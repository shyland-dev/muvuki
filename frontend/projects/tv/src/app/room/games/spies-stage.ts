import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BombIcon, Countdown, I18n, PlayerChip } from '@muvuki/client';
import { SPIES, TEAMS, type SpiesView } from '@muvuki/shared';

@Component({
  selector: 'app-spies-stage',
  imports: [BombIcon, Countdown, PlayerChip],
  templateUrl: './spies-stage.html',
  styleUrl: './spies-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpiesStage {
  readonly game = input.required<SpiesView>();
  protected readonly i18n = inject(I18n);
  protected readonly teams = TEAMS;
  protected readonly stop = SPIES.stop;

  protected voters(option: number): string[] {
    return this.game()
      .votes.filter((vote) => vote.option === option)
      .map((vote) => vote.playerId);
  }
}
