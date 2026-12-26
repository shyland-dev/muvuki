import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RaceMark } from '@muvuki/client';
import { RACE, type RaceView } from '@muvuki/shared';
import { move, playFrames } from './frames';

@Component({
  selector: 'app-race-stage',
  imports: [Countdown, PlayerChip, RaceMark],
  templateUrl: './race-stage.html',
  styleUrl: './race-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RaceStage {
  readonly game = input.required<RaceView>();
  protected readonly i18n = inject(I18n);
  private readonly frame = playFrames(this.game, 1_500);
  protected readonly isCrowded = computed(() => this.game().players.length > 6);
  protected readonly last = RACE.cells - 1;
  /** A trilha vai e volta. */
  protected readonly places = Array.from({ length: RACE.cells }, (_, cell) => {
    const row = Math.floor(cell / RACE.columns);
    const column = cell % RACE.columns;
    return { row, column: row % 2 ? RACE.columns - 1 - column : column };
  });
  /** Quem divide a casa fica lado a lado. */
  protected readonly tokens = computed(() => {
    const frame = this.game().frames[this.frame()]!;
    const perRow = this.isCrowded() ? 6 : 3;
    return frame.map(({ playerId, cell }, index) => {
      const { row, column } = this.places[cell!]!;
      const slot = frame.slice(0, index).filter((other) => other.cell === cell).length;
      return {
        playerId,
        place: move(column, row),
        slot: move(slot % perRow, Math.floor(slot / perRow)),
      };
    });
  });
  protected readonly rows = computed(() => {
    const { phase, players, picks, chosen } = this.game();
    return players.map((playerId) => ({
      playerId,
      pick: phase === 'moving' ? picks.find((pick) => pick.playerId === playerId) : undefined,
      isWaiting: phase === 'choosing' && !chosen.includes(playerId),
    }));
  });
}
