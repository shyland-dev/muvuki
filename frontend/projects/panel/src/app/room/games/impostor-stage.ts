import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import type { ImpostorView } from '@muvuki/shared';

@Component({
  selector: 'app-impostor-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './impostor-stage.html',
  styles: `
    :host {
      display: contents;
    }

    .detail {
      --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 10);

      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 10);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorStage {
  readonly game = input.required<ImpostorView>();
  protected readonly i18n = inject(I18n);
  /** Na ordem em que deram a primeira dica. */
  protected readonly cluePlayers = computed(() => [
    ...new Set(this.game().clues.map((clue) => clue.playerId)),
  ]);

  protected cluesOf(playerId: string): string {
    return this.game()
      .clues.filter((clue) => clue.playerId === playerId)
      .map((clue) => clue.text ?? this.i18n.text().noClue)
      .join(' · ');
  }

  protected voteOf(playerId: string): string | undefined {
    return this.game().result?.votes.find((vote) => vote.from === playerId)?.to;
  }
}
