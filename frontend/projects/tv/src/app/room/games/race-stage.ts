import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RaceTrack } from '@muvuki/client';
import type { RaceView } from '@muvuki/shared';

@Component({
  selector: 'app-race-stage',
  imports: [Countdown, PlayerChip, RaceTrack],
  templateUrl: './race-stage.html',
  styleUrl: './race-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RaceStage {
  readonly game = input.required<RaceView>();
  protected readonly i18n = inject(I18n);
}
