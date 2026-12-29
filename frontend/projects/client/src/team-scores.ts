import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PlayerView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { teamStandings } from './rank';

/** Placar dos dois times, com quem está na frente primeiro. Não mostra nada sem times. */
@Component({
  selector: 'mv-team-scores',
  template: `
    @if (teams().length) {
      <p>
        @for (item of teams(); track item.team) {
          <span class="team" [style.color]="'var(--muvuki-team-text-' + item.team + ')'">
            {{ i18n.text().teams[item.team] }} <strong>{{ item.score }}</strong>
          </span>
        }
        <small>{{ i18n.text().teamAverage }}</small>
      </p>
    }
  `,
  styles: `
    p {
      margin-top: 0;
      margin-bottom: 0;
      font-size: var(--muvuki-team-size, calc(var(--shy-responsive-unit) * 12));
      text-align: center;
    }

    .team {
      display: inline-block;
      margin-right: calc(var(--shy-responsive-unit) * 6);
      margin-left: calc(var(--shy-responsive-unit) * 6);
      font-weight: 600;
    }

    .team:first-child strong {
      font-size: 130%;
    }

    small {
      display: block;
      color: var(--shy-color-text-muted);
      font-size: 65%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamScores {
  readonly players = input.required<readonly PlayerView[]>();
  protected readonly i18n = inject(I18n);
  protected readonly teams = computed(() => teamStandings(this.players()));
}
