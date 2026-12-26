import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Chest, Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type AuctionView } from '@muvuki/shared';

@Component({
  selector: 'app-auction-stage',
  imports: [Chest, Countdown, PlayerChip],
  templateUrl: './auction-stage.html',
  styleUrl: './auction-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuctionStage {
  readonly game = input.required<AuctionView>();
  protected readonly i18n = inject(I18n);
}
