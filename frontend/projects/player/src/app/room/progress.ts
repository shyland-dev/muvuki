import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PlayerChip, doneOf } from '@muvuki/client';
import type { GameView } from '@muvuki/shared';

/** Nas salas sem painel, quem já respondeu nesta etapa. */
@Component({
  selector: 'app-progress',
  imports: [PlayerChip],
  template: `
    @for (id of players(); track id) {
      <mv-player mini [class.pending]="!done()!.includes(id)" [playerId]="id" />
    }
  `,
  styles: `
    :host {
      display: block;
      line-height: 2;
      text-align: center;
    }

    :host:empty {
      display: none;
    }

    mv-player {
      margin-right: calc(var(--shy-responsive-unit) * 2);
      margin-left: calc(var(--shy-responsive-unit) * 2);
    }

    .pending {
      opacity: 0.35;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Progress {
  readonly game = input.required<GameView>();
  protected readonly done = computed(() => doneOf(this.game()));
  protected readonly players = computed(() => {
    const game = this.game();
    if (!this.done()) return [];
    if (game.id === 'sequence' || game.id === 'sumo') return game.alive;
    const idle = game.id === 'choice' ? game.authorId : game.id === 'tune' ? game.guideId : null;
    return game.players.filter((id) => id !== idle);
  });
}
