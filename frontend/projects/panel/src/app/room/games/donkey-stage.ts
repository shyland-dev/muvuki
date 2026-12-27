import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, DonkeyTable, I18n, PlayerChip } from '@muvuki/client';
import { type DonkeyView } from '@muvuki/shared';

@Component({
  selector: 'app-donkey-stage',
  imports: [Countdown, DonkeyTable, PlayerChip],
  templateUrl: './donkey-stage.html',
  styleUrl: './donkey-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonkeyStage {
  readonly game = input.required<DonkeyView>();
  protected readonly i18n = inject(I18n);
}
