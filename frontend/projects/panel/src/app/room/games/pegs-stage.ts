import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PegsBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import type { PegsView } from '@muvuki/shared';

@Component({
  selector: 'app-pegs-stage',
  imports: [Countdown, PegsBoard, PlayerChip],
  templateUrl: './pegs-stage.html',
  styleUrl: './pegs-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PegsStage {
  readonly game = input.required<PegsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
}
