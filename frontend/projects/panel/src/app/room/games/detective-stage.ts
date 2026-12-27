import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip } from '@muvuki/client';
import { DETECTIVE, type DetectiveView } from '@muvuki/shared';

@Component({
  selector: 'app-detective-stage',
  imports: [Countdown, PlayerChip],
  templateUrl: './detective-stage.html',
  styleUrl: './detective-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetectiveStage {
  readonly game = input.required<DetectiveView>();
  protected readonly i18n = inject(I18n);
  protected readonly visits = DETECTIVE.visits;
  protected readonly rooms = Array.from({ length: DETECTIVE.perKind }, (_, room) => room);

  protected visitors(room: number): string[] {
    return this.game()
      .places.filter((place) => place.room === room)
      .map(({ playerId }) => playerId);
  }
}
