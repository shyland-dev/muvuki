import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, MemoryBoard, PlayerChip } from '@muvuki/client';
import type { MemoryView } from '@muvuki/shared';

@Component({
  selector: 'app-memory-stage',
  imports: [Countdown, MemoryBoard, PlayerChip],
  templateUrl: './memory-stage.html',
  styleUrl: './memory-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MemoryStage {
  readonly game = input.required<MemoryView>();
  protected readonly i18n = inject(I18n);
}
