import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { GameIcon, I18n, formatDuration } from '@muvuki/client';
import type { RoomView } from '@muvuki/shared';

/** Partidas anteriores e placares de outras formações da sala. */
@Component({
  selector: 'app-history-panel',
  imports: [GameIcon],
  templateUrl: './history-panel.html',
  styleUrl: './history-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPanel {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly formatDuration = formatDuration;
}
