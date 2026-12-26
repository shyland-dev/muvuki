import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BossFace, Countdown, I18n, Ink, Meter, PlayerChip } from '@muvuki/client';
import type { BossView } from '@muvuki/shared';

@Component({
  selector: 'app-boss-stage',
  imports: [BossFace, Countdown, Ink, Meter, PlayerChip],
  templateUrl: './boss-stage.html',
  styleUrl: './boss-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BossStage {
  readonly game = input.required<BossView>();
  protected readonly i18n = inject(I18n);
  protected readonly isLast = computed(() => this.game().round === this.game().rounds);
}
