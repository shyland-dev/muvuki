import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CavePath, Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type CaveView } from '@muvuki/shared';

@Component({
  selector: 'app-cave-stage',
  imports: [CavePath, Countdown, PlayerChip],
  templateUrl: './cave-stage.html',
  styleUrl: './cave-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaveStage {
  readonly game = input.required<CaveView>();
  protected readonly i18n = inject(I18n);
}
