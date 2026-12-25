import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Countdown, PlayerChip } from '@muvuki/client';
import type { ImpostorView } from '@muvuki/shared';

@Component({
  selector: 'app-impostor-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './impostor-stage.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorStage {
  readonly game = input.required<ImpostorView>();
}
