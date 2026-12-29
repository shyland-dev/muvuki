import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import type { BoardFrame, SumoView } from '@muvuki/shared';
import { PlayerChip } from '../player-chip';
import { move, playFrames } from './frames';
import { tilePath } from './tiles';

/** Plataforma do Sumô. Com `compact`, no tamanho de um celular. */
@Component({
  selector: 'mv-sumo-ring',
  imports: [PlayerChip],
  templateUrl: './sumo-ring.html',
  styleUrl: './sumo-ring.scss',
  host: { '[class.compact]': 'compact()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SumoRing {
  readonly game = input.required<SumoView>();
  readonly compact = input(false, { transform: booleanAttribute });
  protected readonly tile = tilePath(0, 0);
  private readonly frame = playFrames(this.game, 700);
  /** Voltas da borda que já não existem neste quadro. */
  private readonly gone = computed(() => {
    const { phase, frames, fallen, falling } = this.game();
    return phase !== 'planning' && this.frame() === frames.length - 1 ? falling : fallen;
  });
  protected readonly cells = computed(() => {
    const { columns, rows, falling } = this.game();
    return Array.from({ length: columns * rows }, (_, cell) => {
      const [x, y] = [cell % columns, Math.floor(cell / columns)];
      const ring = Math.min(x, y, columns - 1 - x, rows - 1 - y);
      return { gone: ring < this.gone(), shaking: ring < falling };
    });
  });
  /** Quem cai some do último lugar em que esteve. */
  protected readonly tokens = computed(() => {
    const { frames, columns, players } = this.game();
    const seen = frames.slice(0, this.frame() + 1);
    const at = (frame: BoardFrame, id: string) =>
      frame.find(({ playerId }) => playerId === id)?.cell ?? null;
    return players.map((playerId) => {
      const cells = seen.map((frame) => at(frame, playerId));
      const cell = [...cells].reverse().find((item) => item !== null) ?? 0;
      const isOut = cells[cells.length - 1] === null;
      return {
        playerId,
        isOut,
        transform: `${move(cell % columns, Math.floor(cell / columns))} scale(${isOut ? 0 : 1})`,
      };
    });
  });
}
