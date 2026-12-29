import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, inkOf } from '@muvuki/client';
import { TRUTH_BETS, type ChoiceView } from '@muvuki/shared';

@Component({
  selector: 'app-choice-pad',
  imports: [Countdown, PlayerChip],
  templateUrl: './choice-pad.html',
  styleUrl: './choice-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoicePad {
  readonly game = input.required<ChoiceView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly entry = computed(
    () => this.game().result?.entries.find((entry) => entry.playerId === this.you()) ?? null,
  );

  protected readonly isAuthor = computed(() => this.game().authorId === this.you());
  protected readonly bets = TRUTH_BETS;
  protected readonly inkOf = inkOf;
  /** Fica na última certeza escolhida. */
  protected readonly chosenBet = signal(0);

  /** Quem já respondeu também muda a certeza. */
  protected chooseBet(bet: number): void {
    this.chosenBet.set(bet);
    const { yourChoice } = this.game();
    if (yourChoice !== null) this.choose(yourChoice);
  }

  protected choose(option: number): void {
    const { round, gameId } = this.game();
    const bet = gameId === 'truth' ? this.chosenBet() : undefined;
    this.socket.act({ type: 'choose', round, option, bet });
  }
}
