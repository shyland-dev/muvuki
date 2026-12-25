import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PlayerChip } from '@muvuki/client';
import type { ReflexView } from '@muvuki/shared';

@Component({
  selector: 'app-reflex-stage',
  imports: [PlayerChip],
  templateUrl: './reflex-stage.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReflexStage {
  readonly game = input.required<ReflexView>();
}
