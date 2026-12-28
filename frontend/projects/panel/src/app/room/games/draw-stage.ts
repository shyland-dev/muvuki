import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Drawing, I18n, PlayerChip, WordHistory } from '@muvuki/client';
import type { DrawView } from '@muvuki/shared';

@Component({
  selector: 'app-draw-stage',
  imports: [Countdown, Drawing, PlayerChip, WordHistory],
  templateUrl: './draw-stage.html',
  styleUrl: './draw-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawStage {
  readonly game = input.required<DrawView>();
  protected readonly i18n = inject(I18n);
  /** No fim da rodada, a palavra dela já está em destaque. */
  protected readonly earlier = computed(() =>
    this.game().phase === 'reveal' ? this.game().past.slice(1) : this.game().past,
  );
  /** Quantas palavras cabem abaixo das pessoas. */
  protected readonly room = computed(() => {
    const { phase, solved, players } = this.game();
    if (phase === 'choosing') return 8;
    const people = phase === 'reveal' ? players.length : solved.length;
    return people > 6 ? 0 : people > 3 ? 2 : 4;
  });
}
