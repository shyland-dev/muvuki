import {
  ChangeDetectionStrategy,
  Component,
  computed,
  linkedSignal,
  inject,
  input,
} from '@angular/core';
import {
  ConfirmTap,
  Countdown,
  Die,
  I18n,
  PlayerChip,
  RoomSocket,
  YachtTable,
} from '@muvuki/client';
import { YACHT, type YachtView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-yacht-pad',
  imports: [Countdown, Die, PlayerChip, YachtTable, ButtonComponent],
  templateUrl: './yacht-pad.html',
  styleUrl: './yacht-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class YachtPad {
  readonly game = input.required<YachtView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly rolls = YACHT.rolls;
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  /** Máscara dos dados guardados. Vale entre as jogadas e zera na vez seguinte. */
  protected readonly held = linkedSignal({ source: () => this.game().round, computation: () => 0 });
  protected readonly canPlay = computed(
    () => this.game().phase === 'playing' && this.seat()?.line === null,
  );
  protected readonly canRoll = computed(() => this.canPlay() && this.seat()!.rolls < YACHT.rolls);
  protected readonly leader = computed(
    () => this.game().seats.reduce((a, b) => (b.total > a.total ? b : a)).playerId,
  );

  protected isHeld(index: number): boolean {
    return !!(this.held() & (1 << index));
  }

  protected hold(index: number): void {
    this.held.update((held) => held ^ (1 << index));
  }

  protected roll(): void {
    this.act(this.held());
  }

  protected readonly confirm = new ConfirmTap();

  /** Zerar uma linha pede dois toques. */
  protected score(line: number): void {
    if (!this.game().yours!.worth[line] && !this.confirm.tap(`${line}`)) return;
    this.act(YACHT.score + line);
  }

  private act(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().yours!.step, option });
  }
}
