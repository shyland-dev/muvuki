import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { DrawView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';

/** As palavras que já saíram no Rabisco, com quem desenhou e quantos acertaram. */
@Component({
  selector: 'mv-word-history',
  imports: [PlayerChip],
  template: `
    @let t = i18n.text();
    @if (shown().length) {
      <h2>{{ t.drawPast }}</h2>
      <ul>
        @for (item of shown(); track $index) {
          <li>
            <mv-player mini [playerId]="item.playerId" />
            <strong>{{ item.word }}</strong>
            <span>{{ t.drawPastCount(item.solved, item.guessers) }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    h2 {
      margin-top: 0;
      margin-bottom: calc(var(--shy-responsive-unit) * 2);
      color: var(--shy-color-text-muted);
      font-size: 80%;
      font-weight: 600;
    }

    ul {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      margin-top: 0;
      margin-bottom: 0;
      padding-left: 0;
      list-style-type: none;
    }

    li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }

    strong {
      overflow-wrap: anywhere;
    }

    span {
      color: var(--shy-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordHistory {
  readonly past = input.required<DrawView['past']>();
  readonly limit = input(Infinity);
  protected readonly i18n = inject(I18n);
  protected readonly shown = computed(() => this.past().slice(0, this.limit()));
}
