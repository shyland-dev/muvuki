import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import type { BossView, ConquestView, DuelView, TugView } from '@muvuki/shared';

/** Pergunta rápida e particular: o próximo desafio chega assim que o jogador responde. */
@Component({
  selector: 'app-quick-challenge',
  templateUrl: './quick-challenge.html',
  styleUrl: './quick-challenge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickChallengePad {
  /** O estado inteiro: dois erros seguidos trazem o mesmo `lockedMs`, e o bloqueio precisa recomeçar. */
  readonly game = input.required<BossView | ConquestView | DuelView | TugView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  /** Espera depois de um erro. */
  protected readonly locked = signal(false);

  constructor() {
    effect((onCleanup) => {
      const { lockedMs } = this.game();
      this.locked.set(lockedMs > 0);
      const timer = setTimeout(() => this.locked.set(false), lockedMs);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
