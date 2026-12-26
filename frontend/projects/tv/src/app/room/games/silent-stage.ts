import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Glyph, I18n, PlayerChip } from '@muvuki/client';
import { type SilentView } from '@muvuki/shared';

@Component({
  selector: 'app-silent-stage',
  imports: [Countdown, Glyph, PlayerChip],
  templateUrl: './silent-stage.html',
  styleUrl: './silent-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SilentStage {
  readonly game = input.required<SilentView>();
  protected readonly i18n = inject(I18n);
  protected readonly maxLives = [0, 1, 2];
}
