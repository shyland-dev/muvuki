import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, SuitCardFace } from '@muvuki/client';
import { type ChoiceView } from '@muvuki/shared';

@Component({
  selector: 'app-choice-stage',
  imports: [Countdown, PlayerChip, SuitCardFace],
  templateUrl: './choice-stage.html',
  styleUrl: './choice-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceStage {
  readonly game = input.required<ChoiceView>();
  protected readonly i18n = inject(I18n);
}
