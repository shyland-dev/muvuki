import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SeaMap } from '@muvuki/client';
import { TEAMS, type FleetView } from '@muvuki/shared';

@Component({
  selector: 'app-fleet-stage',
  imports: [Countdown, PlayerChip, SeaMap],
  templateUrl: './fleet-stage.html',
  styleUrl: './fleet-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FleetStage {
  readonly game = input.required<FleetView>();
  protected readonly i18n = inject(I18n);
  protected readonly teams = TEAMS;
}
