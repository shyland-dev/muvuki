import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { TuneView } from '@muvuki/shared';
import { PlayerChip } from './player-chip';

/** A escala do Sintonia: as duas pontas, as marcas de cada um, a média e o ponto secreto. */
@Component({
  selector: 'mv-tune-scale',
  imports: [PlayerChip],
  template: `
    <div class="ends">
      <strong>{{ game().left }}</strong>
      <strong>{{ game().right }}</strong>
    </div>
    <div class="area">
      <div class="track"></div>
      @if (game().target !== null) {
        <div class="target" [style.left.%]="game().target"></div>
      }
      @if (game().result && game().result!.average !== null) {
        <div class="average" [style.left.%]="game().result!.average"></div>
      }
      @for (marker of game().markers; track marker.playerId; let odd = $odd) {
        <mv-player
          mini
          class="marker"
          [class.low]="odd"
          [style.left.%]="marker.value"
          [playerId]="marker.playerId"
        />
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .ends {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: calc(var(--shy-responsive-unit) * 8);
      font-size: var(--muvuki-scale-font, calc(var(--shy-responsive-unit) * 10));
      text-align: left;

      strong:last-child {
        text-align: right;
      }
    }

    /* As marcas ficam em duas linhas, acima e abaixo, para não se cobrirem tanto. */
    .area {
      position: relative;
      height: calc(var(--muvuki-scale-size) * 3);
      margin-right: var(--muvuki-scale-size);
      margin-left: var(--muvuki-scale-size);
    }

    .track,
    .target,
    .average,
    .marker {
      position: absolute;
    }

    .track {
      top: var(--muvuki-scale-size);
      right: calc(var(--muvuki-scale-size) * -1);
      left: calc(var(--muvuki-scale-size) * -1);
      height: var(--muvuki-scale-size);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      background-image: linear-gradient(to right, var(--muvuki-ink-1), var(--muvuki-ink-0));
    }

    /* 24% de largura: a faixa que ainda dá mais da metade dos pontos. */
    .target {
      top: calc(var(--muvuki-scale-size) * 0.7);
      width: 24%;
      height: calc(var(--muvuki-scale-size) * 1.6);
      background-image: linear-gradient(
        to right,
        transparent,
        var(--muvuki-accent-400) 45%,
        white 50%,
        var(--muvuki-accent-400) 55%,
        transparent
      );
      transform: translateX(-50%);
    }

    .average {
      top: calc(var(--muvuki-scale-size) * 0.5);
      width: calc(var(--shy-responsive-unit) * 3);
      height: calc(var(--muvuki-scale-size) * 2);
      background-color: var(--shy-neutral-950);
      transform: translateX(-50%);
    }

    .marker {
      --muvuki-avatar-size: calc(var(--muvuki-scale-size) * 0.7);

      top: 0;
      transform: translateX(-50%);
      transition-property: left;
      transition-duration: 200ms;
    }

    .low {
      top: calc(var(--muvuki-scale-size) * 2.1);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TuneScale {
  readonly game = input.required<TuneView>();
}
