import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CardTable, Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { CardTableView } from '@muvuki/shared';

@Component({
  selector: 'app-card-stage',
  imports: [CardTable, Countdown, PlayerChip],
  templateUrl: './card-stage.html',
  styleUrl: './card-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardStage {
  readonly game = input.required<CardTableView>();
  protected readonly i18n = inject(I18n);
  /** Vazio com empate no primeiro lugar. */
  protected readonly winner = computed(() => {
    const winners = this.game().seats.filter(({ place }) => place === 0);
    return winners.length === 1 ? winners[0]!.playerId : '';
  });
  protected readonly loser = computed(() => {
    const { seats } = this.game();
    return seats.find(({ place }) => place === seats.length - 1)?.playerId ?? '';
  });
}
