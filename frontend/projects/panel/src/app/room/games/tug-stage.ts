import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, Rope } from '@muvuki/client';
import { TEAMS, type TugView } from '@muvuki/shared';

@Component({
  selector: 'app-tug-stage',
  imports: [Countdown, PlayerChip, Rope],
  templateUrl: './tug-stage.html',
  styleUrl: './tug-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TugStage {
  readonly game = input.required<TugView>();
  protected readonly i18n = inject(I18n);
  protected readonly teams = TEAMS;
}
