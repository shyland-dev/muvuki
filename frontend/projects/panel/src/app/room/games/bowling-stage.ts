import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BowlingPins, Countdown, I18n, PlayerChip, bowlingMarks } from '@muvuki/client';
import type { BowlingBall, BowlingView } from '@muvuki/shared';

@Component({
  selector: 'app-bowling-stage',
  imports: [BowlingPins, Countdown, PlayerChip],
  templateUrl: './bowling-stage.html',
  styleUrl: './bowling-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BowlingStage {
  readonly game = input.required<BowlingView>();
  protected readonly i18n = inject(I18n);
  protected readonly marks = bowlingMarks;

  protected fallen(balls: readonly BowlingBall[]): number[] {
    return balls.flatMap((ball) => ball.fallen);
  }

  protected isClear(balls: readonly BowlingBall[]): boolean {
    return this.fallen(balls).length === 10;
  }
}
