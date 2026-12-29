import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Die, I18n, LiarTable, PlayerChip, RoomSocket, resetOn } from '@muvuki/client';
import { LIAR, type LiarView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-liar-pad',
  imports: [Countdown, Die, LiarTable, PlayerChip, ButtonComponent],
  templateUrl: './liar-pad.html',
  styleUrl: './liar-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiarPad {
  readonly game = input.required<LiarView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly faces = [2, 3, 4, 5, 6];
  protected readonly isYourTurn = computed(() => this.game().turn === this.you());
  protected readonly top = computed(() => Math.min(LIAR.max, this.game().total));
  /** A menor aposta que vale. A cada jogada, a escolha volta para ela. */
  protected readonly draft = resetOn(
    () => this.game().step,
    () => {
      const { bid, total } = this.game();
      if (!bid) return { count: Math.max(1, Math.floor(total / 4)), face: 2 };
      return bid.face < 6
        ? { count: bid.count, face: bid.face + 1 }
        : { count: bid.count + 1, face: 2 };
    },
  );
  /** O número que conta: o da aposta de verdade ou, na sua vez, o que você está escolhendo. */
  protected readonly shown = computed(() =>
    this.isYourTurn() ? this.draft().face : this.game().bid?.face,
  );
  protected readonly isValid = computed(() => {
    const { bid } = this.game();
    const { count, face } = this.draft();
    if (count > this.top()) return false;
    return !bid || count > bid.count || (count === bid.count && face > bid.face);
  });

  protected change(by: number): void {
    this.draft.update(({ count, face }) => ({ count: count + by, face }));
  }

  protected setFace(face: number): void {
    this.draft.update(({ count }) => ({ count, face }));
  }

  protected bet(): void {
    const { count, face } = this.draft();
    this.act((count - 1) * 5 + face - 2);
  }

  protected doubt(): void {
    this.act(LIAR.doubt);
  }

  private act(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
