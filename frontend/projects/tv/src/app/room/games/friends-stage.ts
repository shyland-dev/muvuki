import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { FriendsView } from '@muvuki/shared';

/** A escrita das perguntas. As respostas usam a tela dos jogos de escolha. */
@Component({
  selector: 'app-friends-stage',
  imports: [Countdown, PlayerChip],
  template: `
    @let t = i18n.text();
    <header class="stage-header">
      <span>{{ t.games.friends.name }}</span>
      <mv-countdown class="clock" [remainingMs]="game().remainingMs ?? 0" />
    </header>
    <section class="stage-center">
      <h1 class="headline">{{ t.friendsWrite }}</h1>
      <p class="lead">{{ t.friendsExample }}</p>
      <ul class="people">
        @for (id of game().players; track id) {
          <li [class.pending]="!game().done.includes(id)"><mv-player [playerId]="id" /></li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FriendsStage {
  readonly game = input.required<FriendsView>();
  protected readonly i18n = inject(I18n);
}
