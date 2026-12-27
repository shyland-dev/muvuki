import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import { type Team, type TabooView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-taboo-pad',
  imports: [ButtonComponent, Countdown, PlayerChip],
  templateUrl: './taboo-pad.html',
  styleUrl: './taboo-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabooPad {
  readonly game = input.required<TabooView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly words = computed(() => this.i18n.text().wordTeams[this.game().id]);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly team = computed<Team>(() =>
    this.game().sides[1].includes(this.you()) ? 1 : 0,
  );
  protected readonly isSpeaker = computed(() => this.game().speakerId === this.you());
  protected readonly isRival = computed(() => this.game().turn !== this.team());

  protected start(): void {
    this.socket.act({ type: 'seen' });
  }

  protected answer(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
