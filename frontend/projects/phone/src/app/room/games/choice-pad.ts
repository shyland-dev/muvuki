import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, SuitCardFace } from '@muvuki/client';
import { type ChoiceView } from '@muvuki/shared';

@Component({
  selector: 'app-choice-pad',
  imports: [Countdown, PlayerChip, SuitCardFace],
  templateUrl: './choice-pad.html',
  styleUrl: './choice-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoicePad {
  readonly game = input.required<ChoiceView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly entry = computed(
    () => this.game().result?.entries.find((entry) => entry.playerId === this.you()) ?? null,
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
