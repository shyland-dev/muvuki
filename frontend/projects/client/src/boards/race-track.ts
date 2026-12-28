import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { RACE, type RaceView } from '@muvuki/shared';
import { PlayerChip } from '../player-chip';
import { RaceMark } from '../race-mark';
import { RoomSocket } from '../room-socket';
import { move, playFrames, sideBySide } from './frames';

/** Pista da Corrida Maluca, com o que cada um escolheu. Com `compact`, no tamanho de um celular. */
@Component({
  selector: 'mv-race-track',
  imports: [PlayerChip, RaceMark],
  templateUrl: './race-track.html',
  styleUrl: './race-track.scss',
  host: { '[class.compact]': 'compact()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RaceTrack {
  readonly game = input.required<RaceView>();
  readonly compact = input(false, { transform: booleanAttribute });
  private readonly socket = inject(RoomSocket);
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
    sideBySide(this.game().frames[this.frame()]!, this.isCrowded() ? 4 : 3).map((token) => {
      const { row, column } = this.places[token.cell]!;
      return { ...token, place: move(column, row) };
    }),
  );
  /** Casa de quem está com este aparelho. */
  protected readonly yourCell = computed(() => {
    const you = this.socket.room()?.you;
    return this.tokens().find(({ playerId }) => playerId === you)?.cell;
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
