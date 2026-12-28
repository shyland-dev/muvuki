import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { PlayerChip } from './player-chip';
import { REACTION_MS, RoomSocket } from './room-socket';

/** Quantas aparecem ao mesmo tempo em um aparelho. */
const EDGE_LIMIT = 4;

/**
 * Reações que sobem pela tela. No painel, por toda a largura; nos aparelhos (`edge`), poucas e pequenas, na beirada,
 * para não cobrir a jogada. Só `transform` e `opacity`, leves para as TVs antigas.
 */
@Component({
  selector: 'mv-reactions',
  imports: [PlayerChip],
  template: `
    @for (item of items(); track item.id) {
      <div [style.left.%]="leftOf(item.id)" [style.animation-duration.ms]="duration">
        <img alt="" [src]="'reactions/' + item.reaction + '.svg'" />
        <mv-player mini [playerId]="item.playerId" />
      </div>
    }
  `,
  styles: `
    :host {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 1;
      overflow-x: hidden;
      overflow-y: hidden;
      pointer-events: none;
    }

    div {
      display: grid;
      justify-items: center;
      position: absolute;
      bottom: 0;
      animation-name: float;
      animation-timing-function: ease-out;
      animation-fill-mode: both;
    }

    img {
      width: calc(var(--shy-responsive-unit) * 26);
      height: calc(var(--shy-responsive-unit) * 26);
    }

    :host(.edge) div {
      --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 8);

      bottom: 12%;
      animation-name: peek;
    }

    :host(.edge) img {
      width: calc(var(--shy-responsive-unit) * 14);
      height: calc(var(--shy-responsive-unit) * 14);
    }

    @keyframes peek {
      from {
        opacity: 0;
        transform: translateY(0) scale(0.5);
      }
      15% {
        opacity: 0.9;
      }
      60% {
        opacity: 0.9;
      }
      to {
        opacity: 0;
        transform: translateY(calc(var(--shy-dynamic-height-unit) * -30)) scale(1);
      }
    }

    @keyframes float {
      from {
        opacity: 0;
        transform: translateY(calc(var(--shy-responsive-unit) * 40)) scale(0.5);
      }
      15% {
        opacity: 1;
      }
      70% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translateY(calc(var(--shy-dynamic-height-unit) * -55)) scale(1);
      }
    }
  `,
  host: { 'aria-hidden': 'true', '[class.edge]': 'edge()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reactions {
  protected readonly socket = inject(RoomSocket);
  readonly edge = input(false, { transform: booleanAttribute });
  protected readonly duration = REACTION_MS;
  protected readonly items = computed(() => {
    const items = this.socket.reactions();
    if (!this.edge()) return items;
    if (!this.socket.showsReactions()) return [];
    return items.filter(({ playerId }) => !this.socket.muted().has(playerId)).slice(-EDGE_LIMIT);
  });

  /** Espalha pela largura, sem duas seguidas no mesmo lugar. */
  protected leftOf(id: number): number {
    return this.edge() ? 84 + (id % 2) * 7 : 3 + ((id * 37) % 90);
  }
}
