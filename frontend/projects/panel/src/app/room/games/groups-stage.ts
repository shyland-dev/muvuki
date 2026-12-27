import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, WordGroups } from '@muvuki/client';
import { type GroupsView } from '@muvuki/shared';

@Component({
  selector: 'app-groups-stage',
  imports: [Countdown, PlayerChip, WordGroups],
  templateUrl: './groups-stage.html',
  styleUrl: './groups-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupsStage {
  readonly game = input.required<GroupsView>();
  protected readonly i18n = inject(I18n);
}
