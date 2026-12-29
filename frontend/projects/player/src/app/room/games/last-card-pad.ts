import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  CardMoveLine,
  ColorCardFace,
  Countdown,
  DOUBLE_TAP_MS,
  I18n,
  Ink,
  PlayerChip,
  RoomSocket,
  resetOn,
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
  protected readonly isCrowded = computed(() => this.game().seats.length > 6);
  /** Curinga esperando a escolha da cor. Some quando a vez passa. */
  protected readonly wildId = resetOn<number | null>(
    () => this.game().turn,
    () => null,
  );

  protected play(card: ColorCard): void {
    if (card.color === null) this.wildId.set(card.id);
    else this.socket.act({ type: 'card.play', cardId: card.id, color: null });
  }

  protected playWild(color: number): void {
    this.socket.act({ type: 'card.play', cardId: this.wildId()!, color });
    this.wildId.set(null);
  }

  private drawnAt = 0;

  protected draw(): void {
    this.drawnAt = performance.now();
    this.socket.act({ type: 'card.draw' });
  }

  /** O botão de passar aparece no lugar do de comprar: um toque duplo só compra. */
  protected pass(): void {
    if (performance.now() - this.drawnAt < DOUBLE_TAP_MS) return;
    this.socket.act({ type: 'card.pass' });
  }
}
