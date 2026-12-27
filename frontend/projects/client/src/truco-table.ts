import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { Team, TrucoTable } from '@muvuki/shared';
import { SuitCardFace } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';

/** Mesa de Truco: placar das duplas, vira, vaza atual e o que está acontecendo. As cartas usam `--muvuki-card-width`. */
@Component({
  selector: 'mv-truco-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    <div class="score">
      @for (team of teams(); track $index) {
        <span class="side" [style.border-color]="color($index)">
          <strong>{{ table().score[$index] }}</strong>
          @for (id of team; track id) {
            <mv-player
              [playerId]="id"
              [class.quiet]="table().turn !== null && table().turn !== id"
            />
          }
        </span>
      }
    </div>
    <div class="felt">
      <span class="vira">
        <mv-suit-card [card]="table().vira" />
        <small>{{ t.trucoTurned }}</small>
      </span>
      <span class="plays">
        @for (play of table().plays; track play.playerId) {
          <span class="thrown" [style.color]="socket.colorOf(play.playerId)">
            <mv-suit-card [card]="play.card" />
          </span>
        } @empty {
          <span class="gap"></span>
        }
      </span>
      <span class="stake">
        <small>{{ t.trucoWorth }}</small>
        <strong>{{ table().stake }}</strong>
        <span class="tricks">
          @for (index of [0, 1, 2]; track index) {
            <i [class.done]="index < table().tricks.length" [style.color]="trickColor(index)"></i>
          }
        </span>
      </span>
    </div>
    <p
      class="news"
      role="status"
      [class.shout]="table().phase === 'raised'"
      [style.color]="news().color"
    >
      {{ news().text }}
    </p>
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      justify-items: center;
      width: 100%;
    }

    .score {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: calc(var(--shy-responsive-unit) * 6);
      width: 100%;
    }

    .side {
      --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 10);

      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      align-content: start;
      justify-items: center;
      min-width: 0;
      padding-top: calc(var(--shy-responsive-unit) * 3);
      padding-right: calc(var(--shy-responsive-unit) * 3);
      padding-bottom: calc(var(--shy-responsive-unit) * 3);
      padding-left: calc(var(--shy-responsive-unit) * 3);
      border-top-width: calc(var(--shy-responsive-unit) * 2);
      border-top-style: solid;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: var(--shy-neutral-900);
      font-size: calc(var(--shy-responsive-unit) * 8);
    }

    .side strong {
      font-size: calc(var(--shy-responsive-unit) * 20);
      line-height: 1;
    }

    .side mv-player {
      max-width: 100%;
    }

    .quiet {
      opacity: 0.5;
    }

    .felt {
      display: grid;
      grid-template-columns: auto 1fr auto;
      column-gap: calc(var(--shy-responsive-unit) * 7);
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      padding-top: calc(var(--shy-responsive-unit) * 6);
      padding-right: calc(var(--shy-responsive-unit) * 7);
      padding-bottom: calc(var(--shy-responsive-unit) * 6);
      padding-left: calc(var(--shy-responsive-unit) * 7);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 8);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 8);
      background-color: #14503a;
    }

    .vira,
    .stake {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      justify-items: center;
    }

    small {
      color: #cfe9dc;
      font-size: calc(var(--shy-responsive-unit) * 7);
    }

    .plays {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--muvuki-card-width) * 0.2);
      justify-content: center;
    }

    .gap {
      height: calc(var(--muvuki-card-width) * 1.4);
    }

    .thrown {
      border-top-left-radius: calc(var(--muvuki-card-width) * 0.14);
      border-top-right-radius: calc(var(--muvuki-card-width) * 0.14);
      border-bottom-right-radius: calc(var(--muvuki-card-width) * 0.14);
      border-bottom-left-radius: calc(var(--muvuki-card-width) * 0.14);
      box-shadow: 0 0 0 calc(var(--muvuki-card-width) * 0.07) currentColor;
      line-height: 0;
    }

    .stake strong {
      color: #ffffff;
      font-size: calc(var(--shy-responsive-unit) * 22);
      line-height: 1;
    }

    .tricks {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 2);
    }

    i {
      box-sizing: border-box;
      width: calc(var(--shy-responsive-unit) * 6);
      height: calc(var(--shy-responsive-unit) * 6);
      border-top-width: calc(var(--shy-responsive-unit) * 1);
      border-right-width: calc(var(--shy-responsive-unit) * 1);
      border-bottom-width: calc(var(--shy-responsive-unit) * 1);
      border-left-width: calc(var(--shy-responsive-unit) * 1);
      border-top-style: solid;
      border-right-style: solid;
      border-bottom-style: solid;
      border-left-style: solid;
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
    }

    .done {
      background-color: currentColor;
    }

    .news {
      min-height: calc(var(--shy-responsive-unit) * 15);
      margin-top: 0;
      margin-right: 0;
      margin-bottom: 0;
      margin-left: 0;
      font-size: var(--muvuki-news-size, calc(var(--shy-responsive-unit) * 12));
      font-weight: 700;
      line-height: 1.2;
      text-align: center;
    }

    .shout {
      font-size: calc(var(--muvuki-news-size, calc(var(--shy-responsive-unit) * 12)) * 1.7);
      line-height: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrucoTableView {
  readonly table = input.required<TrucoTable>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly teams = computed(() =>
    [0, 1].map((team) => this.table().seats.filter((_, seat) => seat % 2 === team)),
  );
  /** O que se diria em voz alta, na cor da dupla que falou. */
  protected readonly news = computed(() => {
    const text = this.i18n.text();
    const { phase, raise, waiting, result, blind, score } = this.table();
    if (phase === 'raised')
      return { text: text.trucoCalls[raise!]!, color: this.color(1 - waiting!) };
    if (phase === 'eleven') return { text: text.trucoEleven, color: this.color(waiting!) };
    if (phase === 'over')
      return {
        text: text.trucoWon(this.names(score[1] > score[0] ? 1 : 0)),
        color: this.color(score[1] > score[0] ? 1 : 0),
      };
    if (result?.team === null) return { text: text.trucoTied, color: null };
    if (result) {
      const names = this.names(result.team!);
      return {
        text: result.ran
          ? text.trucoRan(names, result.points)
          : text.trucoTook(names, result.points),
        color: this.color(result.team!),
      };
    }
    return { text: blind ? text.trucoBlind : '', color: null };
  });

  protected color(team: number): string {
    return `var(--muvuki-team-${team})`;
  }

  protected trickColor(index: number): string {
    const team = this.table().tricks[index];
    return team === null || team === undefined ? '#a9c9ba' : this.color(team);
  }

  private names(team: Team): string {
    const { bot } = this.i18n.text();
    return this.teams()
      [team]!.map((id) => this.socket.nameOf(id, bot))
      .join(' + ');
  }
}
