import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18n, PlayerChip, SuitCardFace, rankName } from '@muvuki/client';
import type { SlapView } from '@muvuki/shared';

@Component({
  selector: 'app-slap-stage',
  imports: [PlayerChip, SuitCardFace],
  templateUrl: './slap-stage.html',
  styleUrl: './slap-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlapStage {
  readonly game = input.required<SlapView>();
  protected readonly i18n = inject(I18n);
  protected readonly rankName = rankName;
}
