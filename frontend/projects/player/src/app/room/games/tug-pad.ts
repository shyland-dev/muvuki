import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, RoomSocket, Rope } from '@muvuki/client';
import type { TugView } from '@muvuki/shared';
import { QuickChallengePad } from './quick-challenge';

@Component({
  selector: 'app-tug-pad',
  imports: [Countdown, QuickChallengePad, Rope],
  template: `
    @let t = i18n.text();
    <p class="lead">
      {{ t.games.tug.name }} {{ game().round }}/{{ game().rounds }} ·
      <mv-countdown [remainingMs]="game().remainingMs ?? 0" /> s
    </p>
    <p class="lead">
      {{ t.tugYours }}
      <strong [style.color]="'var(--muvuki-team-text-' + team() + ')'">{{
        t.teams[team()]
      }}</strong>
    </p>
    <mv-rope [value]="game().rope" />
    @if (game().phase === 'pulling') {
      <app-quick-challenge [game]="game()" />
    } @else {
      <p class="secret">
        {{
          game().winner === null ? t.tugDraw : game().winner === team() ? t.tugWonYou : t.tugLostYou
        }}
      </p>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TugPad {
  readonly game = input.required<TugView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly team = computed(() =>
    this.game().sides[1].includes(this.socket.room()?.you ?? '') ? 1 : 0,
  );
}
