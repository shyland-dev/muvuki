import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, GlassBridge, I18n, PlayerChip } from '@muvuki/client';
import { type BridgeView } from '@muvuki/shared';

@Component({
  selector: 'app-bridge-stage',
  imports: [Countdown, GlassBridge, PlayerChip],
  templateUrl: './bridge-stage.html',
  styleUrl: './bridge-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BridgeStage {
  readonly game = input.required<BridgeView>();
  protected readonly i18n = inject(I18n);
}
