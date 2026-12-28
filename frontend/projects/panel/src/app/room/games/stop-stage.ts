import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type StopView } from '@muvuki/shared';

@Component({
  selector: 'app-stop-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './stop-stage.html',
  styleUrl: './stop-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StopStage {
  readonly game = input.required<StopView>();
  protected readonly i18n = inject(I18n);
  /** As respostas de cada tema, na ordem dos temas. */
  protected readonly columns = computed(() =>
    this.game().topics.map((topic, index) => ({
      topic,
      entries: this.game().entries.filter((entry) => entry.topic === index),
    })),
  );
}
