import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BRIDGE, type BridgeWalker } from '@muvuki/shared';
import { PlayerChip } from './player-chip';

/** A Ponte de Vidro, da esquerda para a direita, com quem está em cada vidro. */
@Component({
  selector: 'mv-glass-bridge',
  imports: [PlayerChip],
  template: `
    <div class="bank">
      @for (walker of start(); track walker.playerId) {
        <mv-player mini [playerId]="walker.playerId" />
      }
    </div>
    @for (row of rows(); track $index) {
      <div class="pair">
        @for (pane of row; track $index) {
          <div class="pane" [class.broken]="pane.broken">
            @for (walker of pane.walkers; track walker.playerId) {
              <mv-player mini [class.fell]="walker.fell" [playerId]="walker.playerId" />
            }
          </div>
        }
      </div>
    }
    <div class="bank">
      @for (walker of end(); track walker.playerId) {
        <mv-player mini [playerId]="walker.playerId" />
      }
    </div>
  `,
  styles: `
    :host {
      --muvuki-avatar-size: var(--muvuki-bridge-avatar);

      display: grid;
      grid-template-columns: 1.3fr repeat(8, minmax(0, 1fr)) 1.3fr;
      column-gap: var(--muvuki-bridge-gap);
      width: 100%;
    }
    .bank,
    .pane {
      display: flex;
      flex-wrap: wrap;
      align-content: center;
      justify-content: center;
      min-width: 0;
      padding-top: calc(var(--shy-responsive-unit) * 1);
      padding-right: calc(var(--shy-responsive-unit) * 1);
      padding-bottom: calc(var(--shy-responsive-unit) * 1);
      padding-left: calc(var(--shy-responsive-unit) * 1);

      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
    }
    .bank {
      background-color: var(--muvuki-wood-dark);
    }
    .pair {
      display: grid;
      grid-template-rows: 1fr 1fr;
      row-gap: calc(var(--muvuki-bridge-gap) * 2);
      min-width: 0;
    }
    .pane {
      box-sizing: border-box;
      min-height: var(--muvuki-pane-height);
      border-top-width: calc(var(--shy-responsive-unit) * 1);
      border-top-style: solid;
      border-top-color: #8fe3ff;
      border-right-width: calc(var(--shy-responsive-unit) * 1);
      border-right-style: solid;
      border-right-color: #8fe3ff;
      border-bottom-width: calc(var(--shy-responsive-unit) * 1);
      border-bottom-style: solid;
      border-bottom-color: #8fe3ff;
      border-left-width: calc(var(--shy-responsive-unit) * 1);
      border-left-style: solid;
      border-left-color: #8fe3ff;

      background-color: rgba(143, 227, 255, 0.24);
    }
    .broken {
      border-top-style: dashed;
      border-right-style: dashed;
      border-bottom-style: dashed;
      border-left-style: dashed;
      border-top-color: var(--muvuki-ink-0);
      border-right-color: var(--muvuki-ink-0);
      border-bottom-color: var(--muvuki-ink-0);
      border-left-color: var(--muvuki-ink-0);
      background-color: rgba(255, 77, 109, 0.16);
    }
    .fell {
      animation-name: fall;
      animation-duration: 1200ms;
      animation-delay: 300ms;
      animation-fill-mode: forwards;
    }
    @keyframes fall {
      to {
        opacity: 0.25;
        transform: rotate(160deg) scale(0.6);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlassBridge {
  readonly walkers = input.required<readonly BridgeWalker[]>();
  protected readonly start = computed(() => this.walkers().filter(({ row }) => row < 0));
  protected readonly end = computed(() =>
    this.walkers().filter(({ row }) => row === BRIDGE.length),
  );
  protected readonly rows = computed(() =>
    Array.from({ length: BRIDGE.length }, (_, row) =>
      ([0, 1] as const).map((side) => {
        const walkers = this.walkers().filter((item) => item.row === row && item.side === side);
        return { walkers, broken: walkers.some(({ fell }) => fell) };
      }),
    ),
  );
}
