import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { GAMES, type GameId } from '@muvuki/shared';
import { GuideArt } from './guide-art';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Como jogar, em três passos ilustrados. `--muvuki-guide-columns` põe os passos lado a lado. */
@Component({
  selector: 'mv-guide-steps',
  imports: [GuideArt],
  template: `
    <p class="rules">{{ rules() }}</p>
    <ol>
      @for (text of i18n.text().guides[gameId()]; track $index) {
        <li>
          <mv-guide-art [gameId]="gameId()" [step]="$index" />
          <p>
            <strong>{{ $index + 1 }}.</strong> {{ text }}
          </p>
        </li>
      }
    </ol>
  `,
  styles: `
    .rules {
      margin-bottom: calc(var(--shy-responsive-unit) * 6);
      color: var(--shy-color-text-muted);
      text-align: center;
    }

    ol {
      display: grid;
      grid-template-columns: var(--muvuki-guide-columns, 1fr);
      row-gap: calc(var(--shy-responsive-unit) * 6);
      column-gap: calc(var(--shy-responsive-unit) * 10);
      margin-top: 0;
      margin-bottom: 0;
      padding-left: 0;
      list-style-type: none;
    }

    li {
      animation-name: muvuki-rise;
      animation-duration: 450ms;
      animation-fill-mode: backwards;
      padding-top: calc(var(--shy-responsive-unit) * 6);
      padding-right: calc(var(--shy-responsive-unit) * 8);
      padding-bottom: calc(var(--shy-responsive-unit) * 6);
      padding-left: calc(var(--shy-responsive-unit) * 8);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 7);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 7);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 7);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 7);
      background-color: var(--shy-color-surface);
      text-align: center;
    }

    li:nth-child(2) {
      animation-delay: 250ms;
    }

    li:nth-child(3) {
      animation-delay: 500ms;
    }

    strong {
      color: var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideSteps {
  readonly gameId = input.required<GameId>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  /** Rodadas e tempo em vigor, com os ajustes do dono. */
  protected readonly rules = computed(() => {
    const id = this.gameId();
    const { rules } = GAMES.find((game) => game.id === id)!;
    const changed = this.socket.room()?.settings.rules[id];
    const t = this.i18n.text();
    const rounds = changed?.rounds ?? rules.rounds?.[0];
    const seconds = changed?.seconds ?? rules.seconds?.[0];
    return [rounds && t.roundCount(rounds), seconds && `${t.rules.seconds}: ${seconds} s`]
      .filter(Boolean)
      .join(' · ');
  });
}
