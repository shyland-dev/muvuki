import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChairsRoom, Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { ChairsView } from '@muvuki/shared';

@Component({
  selector: 'app-chairs-stage',
  imports: [ChairsRoom, Countdown, PlayerChip],
  templateUrl: './chairs-stage.html',
  styleUrl: './chairs-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChairsStage {
  readonly game = input.required<ChairsView>();
  protected readonly i18n = inject(I18n);
  protected readonly standing = computed(() => {
    const { alive, chairs } = this.game();
    return alive.filter((id) => !chairs.some(({ playerId }) => playerId === id));
  });
  protected readonly winner = computed(
    () => this.game().places.find(({ place }) => place === 1)?.playerId,
  );
}
