import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type UniqueView } from '@muvuki/shared';

@Component({
  selector: 'app-unique-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './unique-stage.html',
  styleUrl: './unique-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UniqueStage {
  readonly game = input.required<UniqueView>();
  protected readonly i18n = inject(I18n);
  protected readonly hasWinner = computed(() => this.game().picks?.some(({ points }) => points));
}
