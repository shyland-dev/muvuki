import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RaceMark } from '@muvuki/client';
import { RACE, type RaceView } from '@muvuki/shared';
import { move, playFrames, sideBySide } from './frames';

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
  protected readonly tokens = computed(() =>
    sideBySide(this.game().frames[this.frame()]!, this.isCrowded() ? 6 : 3).map((token) => {
      const { row, column } = this.places[token.cell]!;
      return { ...token, place: move(column, row) };
    }),
  );
  protected readonly rows = computed(() => {
    const { phase, players, picks, chosen } = this.game();
    return players.map((playerId) => ({
      playerId,
      pick: phase === 'moving' ? picks.find((pick) => pick.playerId === playerId) : undefined,
      isWaiting: phase === 'choosing' && !chosen.includes(playerId),
    }));
  });
}
