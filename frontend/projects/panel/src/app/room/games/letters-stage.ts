import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, LetterRing, PlayerChip } from '@muvuki/client';
import type { LettersView } from '@muvuki/shared';

@Component({
  selector: 'app-letters-stage',
  imports: [Countdown, LetterRing, PlayerChip],
  templateUrl: './letters-stage.html',
  styleUrl: './letters-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LettersStage {
  readonly game = input.required<LettersView>();
  protected readonly i18n = inject(I18n);
  protected readonly winner = computed(
    () => this.game().places.find(({ place }) => place === 1)?.playerId,
  );
}
