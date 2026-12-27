import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Goal, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type PenaltyView } from '@muvuki/shared';

@Component({
  selector: 'app-penalty-stage',
  imports: [Countdown, Goal, PlayerChip],
  templateUrl: './penalty-stage.html',
  styleUrl: './penalty-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PenaltyStage {
  readonly game = input.required<PenaltyView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
}
