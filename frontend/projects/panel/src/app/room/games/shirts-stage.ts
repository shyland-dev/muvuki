import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, Shirt } from '@muvuki/client';
import type { ShirtsView } from '@muvuki/shared';

@Component({
  selector: 'app-shirts-stage',
  imports: [Countdown, PlayerChip, Shirt],
  templateUrl: './shirts-stage.html',
  styleUrl: './shirts-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShirtsStage {
  readonly game = input.required<ShirtsView>();
  protected readonly i18n = inject(I18n);
  protected readonly task = computed(() => {
    const t = this.i18n.text();
    const { phase } = this.game();
    if (phase === 'drawing') return t.shirtsDrawPanel;
    return phase === 'writing' ? t.shirtsWritePanel : t.shirtsPairPanel;
  });
}
