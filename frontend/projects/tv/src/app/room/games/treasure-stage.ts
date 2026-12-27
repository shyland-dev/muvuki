import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, IslandMap, PlayerChip, TerrainIcon } from '@muvuki/client';
import { type TreasureView } from '@muvuki/shared';

@Component({
  selector: 'app-treasure-stage',
  imports: [Countdown, IslandMap, PlayerChip, TerrainIcon],
  templateUrl: './treasure-stage.html',
  styleUrl: './treasure-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreasureStage {
  readonly game = input.required<TreasureView>();
  protected readonly i18n = inject(I18n);
  protected readonly kinds = [0, 1, 2, 3] as const;

  protected hasVoted(playerId: string): boolean {
    return this.game().votes.some((vote) => vote.playerId === playerId);
  }
}
