import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  input,
} from '@angular/core';
import {
  CardMoveLine,
  ColorCardFace,
  Countdown,
  I18n,
  Ink,
  PlayerChip,
  RoomSocket,
} from '@muvuki/client';
import type { ColorCard, LastCardView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-last-card-pad',
  imports: [ButtonComponent, CardMoveLine, ColorCardFace, Countdown, Ink, PlayerChip],
  templateUrl: './last-card-pad.html',
  styleUrl: './last-card-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LastCardPad {
  readonly game = input.required<LastCardView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  /** Curinga esperando a escolha da cor. Some quando a vez passa. */
  protected readonly wildId = linkedSignal<string | null, number | null>({
    source: () => this.game().turn,
    computation: () => null,
  });

  protected play(card: ColorCard): void {
    if (card.color === null) this.wildId.set(card.id);
    else this.socket.act({ type: 'card.play', cardId: card.id, color: null });
  }

  protected playWild(color: number): void {
    this.socket.act({ type: 'card.play', cardId: this.wildId()!, color });
    this.wildId.set(null);
  }

  protected draw(): void {
    this.socket.act({ type: 'card.draw' });
  }

  protected pass(): void {
    this.socket.act({ type: 'card.pass' });
  }
}
