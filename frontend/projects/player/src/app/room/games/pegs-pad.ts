import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PegsBoard, PlayerChip, RoomSocket } from '@muvuki/client';
import { PEGS, type PegsView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-pegs-pad',
  imports: [ButtonComponent, Countdown, PegsBoard, PlayerChip],
  templateUrl: './pegs-pad.html',
  styleUrl: './pegs-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PegsPad {
  readonly game = input.required<PegsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly pegs = PEGS;
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().yourStep, option });
  }
}
