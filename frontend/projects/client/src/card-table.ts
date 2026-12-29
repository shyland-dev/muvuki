import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { CardSeat, CardTableView } from '@muvuki/shared';
import { SuitCardFace, rankName } from './cards';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';
import { SEATS } from './seat-styles';

/** A mesa de Copas, Vazas Contadas, Duvido, Mico e Pife: as cartas no meio e, em volta, quantas cada pessoa tem. */
@Component({
  selector: 'mv-card-table',
  imports: [PlayerChip, SuitCardFace],
  template: `
    @let t = i18n.text();
    @let view = game();
    @if (view.id === 'hearts' || view.id === 'bids') {
      <div class="middle">
        @if (view.id === 'bids' && view.phase !== 'reveal') {
          <p class="trump">{{ t.briscolaTrump }} <mv-suit-card [card]="view.trump" /></p>
        }
        <div
          class="felt trick"
          [class.few]="view.trick.length < 7"
          [hidden]="!view.trick.length && (view.phase === 'reveal' || view.phase === 'bidding')"
        >
          @for (item of view.trick; track item.playerId) {
            <span
              class="played"
              [class.taken]="item.playerId === view.takerId"
              [style.color]="socket.colorOf(item.playerId)"
            >
              <mv-suit-card [card]="item.card" />
            </span>
          } @empty {
            <span class="wide">{{ t.presidentClear }}</span>
          }
        </div>
      </div>
    } @else if (view.id === 'cheat') {
      <div class="felt">
        @if (view.result; as result) {
          @for (card of result.cards; track $index) {
            <mv-suit-card class="small" [card]="card" />
          }
          <strong>{{ isLie() ? t.cheatLie : t.cheatTruth }}</strong>
        } @else {
          <mv-suit-card class="small" [card]="null" />
          <span>{{ view.pile }}</span>
          <strong>{{
            view.phase === 'doubting' && view.claim
              ? t.cheatClaim(view.claim.count, rankName(view.claim.rank))
              : t.cheatNext(rankName(view.rank))
          }}</strong>
        }
      </div>
    } @else if (view.id === 'oldmaid') {
      <div class="felt lines">
        @if (view.drawn; as drawn) {
          <span class="route">
            <mv-player [playerId]="drawn.playerId" /> {{ t.oldmaidFrom }}
            <mv-player [playerId]="drawn.fromId" />
          </span>
          <span class="result">
            <mv-suit-card class="small" [card]="drawn.card" />
            @if (drawn.isPair) {
              <strong>{{ t.oldmaidPair }}</strong>
            }
          </span>
        } @else {
          <span>{{ t.oldmaidStart }}</span>
        }
      </div>
    } @else {
      <div class="felt">
        @if (view.winnerMelds; as melds) {
          @for (meld of melds; track $index) {
            <span class="meld">
              @for (card of meld; track $index) {
                <mv-suit-card [card]="card" />
              }
            </span>
          }
        } @else {
          <mv-suit-card [card]="null" />
          <span>{{ view.stock }}</span>
          @if (view.discard; as card) {
            <mv-suit-card [card]="card" />
          }
        }
      </div>
    }
    <!-- A mão de quem joga sem painel: antes das pessoas, para não sair da tela. -->
    <ng-content />
    <ol class="seats" [class.tall]="socket.hasLongName(view.seats)">
      @for (seat of view.seats; track seat.playerId) {
        <li
          [class.turn]="seat.playerId === view.turn"
          [class.won]="seat.place === 0"
          [style.color]="socket.colorOf(seat.playerId)"
        >
          <mv-player [playerId]="seat.playerId" />
          <span class="side">
            @if (seat.place === null) {
              <mv-suit-card class="back" [card]="null" /> {{ seat.cards }}
            } @else {
              <strong>{{ t.place(seat.place + 1) }}</strong>
            }
          </span>
          <span class="note">{{ note(seat) }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    ${SEATS}

    /* No painel, o trunfo fica ao lado da vaza; no aparelho, em cima. */
    .middle {
      display: grid;
      grid-auto-flow: var(--muvuki-felt-flow, row);
      row-gap: calc(var(--shy-responsive-unit) * 6);
      column-gap: calc(var(--shy-responsive-unit) * 14);
      align-items: center;
      justify-items: center;
      max-width: 100%;
    }
    .trump {
      --muvuki-card-width: var(--muvuki-small-card);

      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 5);
      align-items: center;
      margin-top: 0;
      margin-bottom: 0;
      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 11);
    }
    .trick {
      grid-auto-flow: row;
      grid-template-columns: repeat(var(--muvuki-trick-columns, 6), auto);
      row-gap: calc(var(--shy-responsive-unit) * 3);
      column-gap: calc(var(--shy-responsive-unit) * 3);
      justify-content: center;
      --muvuki-card-width: var(--muvuki-small-card);
    }
    .trick[hidden] {
      display: none;
    }
    .trick.few {
      --muvuki-card-width: var(--muvuki-trick-card);
    }
    .wide {
      grid-column-start: 1;
      grid-column-end: -1;
    }
    /* A borda tem a cor de quem jogou. */
    .played {
      padding-top: calc(var(--shy-responsive-unit) * 1.5);
      padding-right: calc(var(--shy-responsive-unit) * 1.5);
      padding-bottom: calc(var(--shy-responsive-unit) * 1.5);
      padding-left: calc(var(--shy-responsive-unit) * 1.5);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 4);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 4);
      background-color: currentColor;
      line-height: 0;
    }
    .taken {
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 2) var(--muvuki-ink-3);
    }
    .small {
      --muvuki-card-width: var(--muvuki-trick-card);
    }
    .felt strong {
      color: var(--muvuki-ink-3);
      font-size: var(--muvuki-felt-text, calc(var(--shy-responsive-unit) * 14));
    }
    .lines {
      grid-auto-flow: var(--muvuki-felt-flow, row);
      row-gap: calc(var(--shy-responsive-unit) * 4);
      justify-items: center;
    }
    .result {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 5);
      align-items: center;
    }
    .route {
      font-size: calc(var(--shy-responsive-unit) * 9);
      text-align: center;
    }
    .meld {
      --muvuki-card-width: var(--muvuki-small-card);

      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--shy-responsive-unit) * 1);
    }
    .back {
      --muvuki-card-width: calc(var(--shy-responsive-unit) * 8);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardTable {
  readonly game = input.required<CardTableView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly rankName = rankName;
  protected readonly isLie = computed(() => {
    const game = this.game();
    return game.id === 'cheat' && !!game.result && game.result.takerId === game.claim?.playerId;
  });

  protected note({ playerId, place, score }: CardSeat): string {
    const game = this.game();
    const t = this.i18n.text();
    switch (game.id) {
      case 'hearts':
        return t.heartsTaken(score ?? 0);
      case 'bids': {
        const bid = game.bids.find((item) => item.playerId === playerId);
        if (!bid) return '';
        if (game.phase === 'bidding') return t.bidsReady;
        return t.bidsCount(score ?? 0, bid.bid ?? 0);
      }
      case 'cheat':
        if (game.phase === 'reveal' || !game.claim || game.phase === 'playing') return '';
        if (game.result?.takerId === playerId) return t.cheatPile(game.result.taken);
        if (game.claim.playerId === playerId) return t.cheatPlayed(game.claim.count);
        if (game.result?.doubterId === playerId) return t.cheatDoubted;
        return game.believers.includes(playerId) ? t.cheatBelieved : '';
      case 'oldmaid':
        if (place === null) return '';
        return place === game.seats.length - 1 ? t.oldmaidStuck : t.oldmaidSafe;
      case 'rummy':
        if (score !== null) return t.rummyMelded(score);
        return game.last?.playerId === playerId ? t.rummyFrom[game.last.from] : '';
    }
  }
}
