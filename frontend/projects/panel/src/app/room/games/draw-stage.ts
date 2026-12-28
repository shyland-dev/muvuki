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
  /** Quantos palpites errados cabem abaixo de quem já acertou. */
  protected readonly missRoom = computed(() => {
    const { length } = this.game().solved;
    return length > 8 ? 0 : length > 5 ? 1 : length > 3 ? 2 : 4;
  });
  /** Quantas palavras cabem abaixo das pessoas. */
  protected readonly room = computed(() => {
    const { phase, solved, players } = this.game();
    if (phase === 'choosing') return 8;
    if (phase === 'reveal') return players.length > 6 ? 0 : players.length > 4 ? 2 : 4;
    return solved.length > 3 ? 0 : solved.length > 2 ? 2 : 4;
  });
}
