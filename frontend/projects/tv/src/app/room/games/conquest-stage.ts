import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, Territory } from '@muvuki/client';
import { TEAMS, type ConquestView } from '@muvuki/shared';

@Component({
  selector: 'app-conquest-stage',
  imports: [Countdown, PlayerChip, Territory],
  templateUrl: './conquest-stage.html',
  styleUrl: './conquest-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConquestStage {
  readonly game = input.required<ConquestView>();
  protected readonly i18n = inject(I18n);
  protected readonly teams = TEAMS;
}
