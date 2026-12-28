import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  Domino,
  I18n,
  PlayerChip,
  RoomSocket,
  resetOn,
  DominoTable,
} from '@muvuki/client';
import { type DominoView } from '@muvuki/shared';

@Component({
  selector: 'app-domino-pad',
  imports: [DominoTable, Countdown, Domino, PlayerChip],
  templateUrl: './domino-pad.html',
  styleUrl: './domino-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DominoPad {
  readonly game = input.required<DominoView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isYourTurn = computed(
    () => this.game().phase === 'playing' && this.game().turn === this.you(),
  );
  /** Os números das duas pontas da mesa. */
  protected readonly ends = computed(() => {
    const { chain } = this.game();
    return chain.length ? [chain[0]!.a, chain[chain.length - 1]!.b] : null;
  });
  /** Peça que serve nas duas pontas, à espera da escolha. */
  protected readonly choosing = resetOn<number | null>(
    () => this.game().step,
    () => null,
  );

  protected pick(index: number): void {
    const { left, right } = this.game().yourHand[index]!;
    const ends = this.ends();
    if (left && right && ends && ends[0] !== ends[1]) this.choosing.set(index);
    else this.play(index, left ? 0 : 1);
  }

  protected play(index: number, side: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option: index * 2 + side });
  }
}
