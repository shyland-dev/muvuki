import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import { TEAMS, type TabooView } from '@muvuki/shared';

@Component({
  selector: 'app-taboo-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './taboo-stage.html',
  styleUrl: './taboo-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabooStage {
  readonly game = input.required<TabooView>();
  protected readonly i18n = inject(I18n);
  protected readonly words = computed(() => this.i18n.text().wordTeams[this.game().id]);
  protected readonly teams = TEAMS;
  /** As mais recentes: uma vez comprida não pode passar da tela. */
  protected readonly log = computed(() => this.game().log.slice(-15));
}
