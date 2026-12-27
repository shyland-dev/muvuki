import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BombIcon, Countdown, Glyph, I18n, PlayerChip } from '@muvuki/client';
import type { DefuseView } from '@muvuki/shared';

@Component({
  selector: 'app-defuse-stage',
  imports: [BombIcon, Countdown, Glyph, PlayerChip],
  templateUrl: './defuse-stage.html',
  styleUrl: './defuse-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DefuseStage {
  readonly game = input.required<DefuseView>();
  protected readonly i18n = inject(I18n);
  /** Uma luz por etapa: acesa se já foi resolvida. */
  protected readonly lights = computed(() =>
    Array.from({ length: this.game().steps }, (_, index) => index < this.game().solved),
  );
}
