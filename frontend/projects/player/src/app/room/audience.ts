import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  ConfirmTap,
  Countdown,
  GameIcon,
  I18n,
  Logo,
  PlayerChip,
  RoomSocket,
} from '@muvuki/client';
import { LIMITS, type AudienceView, type RoomView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { ReactionBar } from './reaction-bar';
import { Watch } from './watch';

/** Aparelho de quem chegou com a sala cheia: reage, aposta e espera uma vaga. */
@Component({
  selector: 'app-audience',
  imports: [ButtonComponent, Countdown, GameIcon, Logo, PlayerChip, ReactionBar, Watch],
  templateUrl: './audience.html',
  styleUrl: './audience.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Audience {
  readonly room = input.required<RoomView>();
  readonly you = input.required<AudienceView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly players = computed(() =>
    this.room().players.filter((player) => player.connected),
  );
  protected readonly hasSeat = computed(
    () => this.room().phase === 'lobby' && this.room().players.length < LIMITS.playersPerRoom,
  );

  protected pick(playerId: string): void {
    this.socket.send({ type: 'audience.pick', playerId });
  }

  protected takeSeat(): void {
    this.socket.send({ type: 'audience.seat' });
  }

  protected readonly confirm = new ConfirmTap();

  protected leave(): void {
    this.socket.send({ type: 'player.leave' });
  }
}
