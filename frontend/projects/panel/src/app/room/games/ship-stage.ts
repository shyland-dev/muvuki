import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n, Meter, PlayerChip } from '@muvuki/client';
import { type ShipView } from '@muvuki/shared';

@Component({
  selector: 'app-ship-stage',
  imports: [Meter, PlayerChip],
  templateUrl: './ship-stage.html',
  styleUrl: './ship-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipStage {
  readonly game = input.required<ShipView>();
  protected readonly i18n = inject(I18n);
  protected readonly isLast = computed(() => this.game().round === this.game().rounds);
}
