import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlayerChip } from './player-chip';
import { REACTION_MS, RoomSocket } from './room-socket';

/** Reações que sobem pela tela: no painel ou, sem ele, em cada aparelho. Só `transform` e `opacity`, leves para as TVs antigas. */
@Component({
  selector: 'mv-reactions',
  imports: [PlayerChip],
  template: `
    @for (item of socket.reactions(); track item.id) {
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
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reactions {
  protected readonly socket = inject(RoomSocket);
  protected readonly duration = REACTION_MS;

  /** Espalha pela largura, sem duas seguidas no mesmo lugar. */
  protected leftOf(id: number): number {
    return 3 + ((id * 37) % 90);
  }
}
