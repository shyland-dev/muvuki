import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import { type BoardFrame, type SumoView } from '@muvuki/shared';
import { move, playFrames } from './frames';

@Component({
  selector: 'app-sumo-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './sumo-stage.html',
  styleUrl: './sumo-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SumoStage {
  readonly game = input.required<SumoView>();
  protected readonly i18n = inject(I18n);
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
