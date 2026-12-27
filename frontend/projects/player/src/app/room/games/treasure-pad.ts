import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  Glyph,
  I18n,
  IslandMap,
  LANDMARKS,
  RoomSocket,
  TerrainIcon,
} from '@muvuki/client';
import { type TreasureView } from '@muvuki/shared';

@Component({
  selector: 'app-treasure-pad',
  imports: [Countdown, Glyph, IslandMap, TerrainIcon],
  templateUrl: './treasure-pad.html',
  styleUrl: './treasure-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreasurePad {
  readonly game = input.required<TreasureView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly landmarks = LANDMARKS;
  protected readonly yourVote = computed(
    () => this.game().votes.find(({ playerId }) => playerId === this.you())?.cell ?? null,
  );

  protected vote(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
