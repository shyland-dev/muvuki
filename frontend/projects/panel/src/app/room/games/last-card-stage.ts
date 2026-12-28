import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CardMoveLine, ColorCardFace, Countdown, I18n, Ink, PlayerChip } from '@muvuki/client';
import type { LastCardView } from '@muvuki/shared';

@Component({
  selector: 'app-last-card-stage',
  imports: [CardMoveLine, ColorCardFace, Countdown, Ink, PlayerChip],
  templateUrl: './last-card-stage.html',
  styleUrl: './last-card-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LastCardStage {
  readonly game = input.required<LastCardView>();
  protected readonly i18n = inject(I18n);
}
