import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  I18n,
  PlayerChip,
  PresidentTable,
  RoomSocket,
  SuitCardFace,
  resetOn,
} from '@muvuki/client';
import { PRESIDENT_PASS, powerOf, type PresidentView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-president-pad',
  imports: [NgTemplateOutlet, Countdown, PlayerChip, PresidentTable, SuitCardFace, ButtonComponent],
  templateUrl: './president-pad.html',
  styleUrl: './president-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PresidentPad {
  readonly game = input.required<PresidentView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly pass = PRESIDENT_PASS;
  protected readonly isYourTurn = computed(() => this.game().turn === this.you());
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  /** Força escolhida, enquanto falta dizer quantas cartas. */
  protected readonly picked = resetOn<number | null>(
    () => this.game().step,
    () => null,
  );
  /** As cartas iguais juntas, com as jogadas possíveis de cada grupo. */
  protected readonly groups = computed(() => {
    const { yourHand, options } = this.game();
    const powers = [...new Set(yourHand.map(powerOf))];
    return powers.map((power) => {
      const cards = yourHand.filter((card) => powerOf(card) === power);
      const plays = options.filter(
        (option) => option !== PRESIDENT_PASS && Math.floor(option / 8) + 3 === power,
      );
      return { power, plays, card: cards[0]!, count: cards.length };
    });
  });
  protected readonly plays = computed(
    () => this.groups().find(({ power }) => power === this.picked())?.plays ?? [],
  );

  /** Com uma jogada só, vai direto. */
  protected pick(power: number, plays: readonly number[]): void {
    if (plays.length === 1) this.choose(plays[0]!);
    else this.picked.set(this.picked() === power ? null : power);
  }

  protected choose(option: number): void {
    this.picked.set(null);
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
