import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, GolfCourseView, I18n, PlayerChip } from '@muvuki/client';
import { type GolfView } from '@muvuki/shared';

@Component({
  selector: 'app-golf-stage',
  imports: [Countdown, GolfCourseView, PlayerChip],
  templateUrl: './golf-stage.html',
  styleUrl: './golf-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GolfStage {
  readonly game = input.required<GolfView>();
  protected readonly i18n = inject(I18n);
}
