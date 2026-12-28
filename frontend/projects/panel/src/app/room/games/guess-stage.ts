import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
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
  protected readonly i18n = inject(I18n);
}
