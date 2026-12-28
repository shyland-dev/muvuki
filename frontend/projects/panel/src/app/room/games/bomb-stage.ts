import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BombIcon, I18n, PlayerChip } from '@muvuki/client';
import type { BombView } from '@muvuki/shared';

@Component({
  selector: 'app-bomb-stage',
  imports: [BombIcon, PlayerChip],
  templateUrl: './bomb-stage.html',
  styleUrl: './bomb-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BombStage {
  readonly game = input.required<BombView>();
  protected readonly i18n = inject(I18n);
}
