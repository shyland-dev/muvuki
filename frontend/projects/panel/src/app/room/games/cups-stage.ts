import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, CupsTable, I18n, PlayerChip } from '@muvuki/client';
import type { CupsView } from '@muvuki/shared';

@Component({
  selector: 'app-cups-stage',
  imports: [Countdown, CupsTable, PlayerChip],
  templateUrl: './cups-stage.html',
  styleUrl: './cups-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CupsStage {
  readonly game = input.required<CupsView>();
  protected readonly i18n = inject(I18n);
  /** Quem apostou em cada copo. */
  protected readonly bets = computed(() => {
    const { cups, picks } = this.game();
    return Array.from({ length: cups }, (_, cup) =>
      (picks ?? []).filter(({ option }) => option === cup),
    );
  });
}
