import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Countdown, PlayerChip, formatNumber } from '@muvuki/client';
import type { GuessView } from '@muvuki/shared';

@Component({
  selector: 'app-guess-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './guess-stage.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuessStage {
  readonly game = input.required<GuessView>();
  protected readonly formatNumber = formatNumber;
}
