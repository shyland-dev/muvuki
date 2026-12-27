import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  CardTable,
  Countdown,
  I18n,
  PlayerChip,
  RoomSocket,
  SuitCardFace,
  rankName,
  resetOn,
} from '@muvuki/client';
import { CHEAT, RUMMY, type CardTableView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-card-pad',
  imports: [NgTemplateOutlet, CardTable, Countdown, PlayerChip, SuitCardFace, ButtonComponent],
  templateUrl: './card-pad.html',
  styleUrl: './card-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardPad {
  readonly game = input.required<CardTableView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly cheat = CHEAT;
  protected readonly rummy = RUMMY;
  protected readonly rankName = rankName;
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isYourTurn = computed(() => this.game().turn === this.you());
  private readonly step = computed(() => this.game().step);
  /** As cartas escolhidas no Duvido. */
  protected readonly picked = resetOn<readonly number[]>(this.step, () => []);
  /** O palpite dado. Nulo: ainda não deu. */
  protected readonly bid = computed(() => {
    const game = this.game();
    if (game.id !== 'bids') return null;
    return game.bids.find(({ playerId }) => playerId === this.you())?.bid ?? null;
  });
  protected readonly calls = computed(() =>
    Array.from({ length: this.game().yourHand.length + 1 }, (_, count) => count),
  );
  protected readonly canJudge = computed(() => {
    const game = this.game();
    if (game.id !== 'cheat' || game.phase !== 'doubting' || !game.participating) return false;
    return game.claim?.playerId !== this.you() && !game.believers.includes(this.you());
  });
  /** As cartas viradas de quem está depois, no Mico. */
  protected readonly theirs = computed(() => {
    const game = this.game();
    if (game.id !== 'oldmaid') return [];
    const target = game.seats.find(({ playerId }) => playerId === game.targetId);
    return Array.from({ length: target?.cards ?? 0 });
  });
  protected readonly hand = computed(() => {
    const game = this.game();
    const isYours = this.isYourTurn();
    return game.yourHand.map((card, index) => {
      const isOpen =
        isYours &&
        (((game.id === 'hearts' || game.id === 'bids') && game.options.includes(index)) ||
          game.id === 'cheat' ||
          (game.id === 'rummy' && game.pick === 'discard'));
      return {
        card,
        isOpen,
        isDull: isYours && (game.id === 'hearts' || game.id === 'bids') && !isOpen,
        isPicked: isYours && this.picked().includes(index),
        isMelded: game.id === 'rummy' && game.yourMelds.some((meld) => meld.includes(index)),
        isNew: game.id === 'rummy' && game.yourNew === index,
      };
    });
  });
  protected readonly hint = computed(() => {
    const game = this.game();
    const t = this.i18n.text();
    if (game.id === 'cheat' && this.isYourTurn()) return t.cheatHint;
    if (game.id === 'rummy') return t.rummyHint(game.yourMelds.flat().length);
    const own = game.seats.find(({ playerId }) => playerId === this.you());
    const bid = this.bid();
    if (bid !== null && game.phase !== 'bidding') return t.bidsGoal(own?.score ?? 0, bid);
    return t.briscolaHand;
  });
  protected readonly ending = computed(() => {
    const { id, seats } = this.game();
    const t = this.i18n.text();
    const place = seats.find(({ playerId }) => playerId === this.you())?.place;
    if (place === undefined || place === null) return t.roundOver;
    if (id === 'oldmaid' && place === seats.length - 1) return t.oldmaidYouLost;
    return place ? t.presidentPlace(place + 1) : t.fourYouWon;
  });

  protected tap(index: number): void {
    if (this.game().id !== 'cheat') return this.choose(index);
    this.picked.update((picked) => {
      if (picked.includes(index)) return picked.filter((item) => item !== index);
      return picked.length < CHEAT.max ? [...picked, index] : picked;
    });
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.step(), option });
  }

  protected send(): void {
    this.socket.act({ type: 'cells', round: this.step(), values: [...this.picked()] });
  }
}
