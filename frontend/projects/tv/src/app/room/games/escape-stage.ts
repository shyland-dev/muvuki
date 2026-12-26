import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ComboValue, Countdown, Glyph, I18n, PlayerChip } from '@muvuki/client';
import { ESCAPE_SIZES, type EscapeView } from '@muvuki/shared';

@Component({
  selector: 'app-escape-stage',
  imports: [ComboValue, Countdown, Glyph, PlayerChip],
  templateUrl: './escape-stage.html',
  styleUrl: './escape-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscapeStage {
  readonly game = input.required<EscapeView>();
  protected readonly i18n = inject(I18n);
  protected readonly slots = computed(() =>
    Array.from({ length: ESCAPE_SIZES[this.game().lock.kind] }, (_, index) => index),
  );
  /** Uma luz por cadeado: acesa se já foi aberto. */
  protected readonly lights = computed(() =>
    Array.from({ length: this.game().locks }, (_, index) => index < this.game().opened),
  );
}
