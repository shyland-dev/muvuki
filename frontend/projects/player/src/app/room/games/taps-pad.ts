import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, AutoFocus } from '@muvuki/client';
import type { TapsView } from '@muvuki/shared';

const SEND_MS = 500;

@Component({
  selector: 'app-taps-pad',
  imports: [AutoFocus, Countdown, PlayerChip],
  templateUrl: './taps-pad.html',
  styleUrl: './reflex-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TapsPad {
  readonly game = input.required<TapsView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly phase = computed(() => this.game().phase);
  protected readonly count = signal(0);
  /** Falso quando o tempo acaba neste aparelho, um pouco antes de o servidor fechar a rodada. */
  protected readonly open = signal(false);
  protected readonly you = computed(() => {
    const id = this.socket.room()?.you;
    return this.game().racers.find((racer) => racer.playerId === id);
  });
  protected readonly ranking = computed(() =>
    [...this.game().racers].sort((a, b) => b.count - a.count),
  );

  constructor() {
    effect((onCleanup) => {
      if (this.phase() !== 'go') return;
      const { round, remainingMs } = untracked(this.game);
      let sent = untracked(this.you)?.count ?? 0;
      this.count.set(sent);
      this.open.set(true);
      const send = () => {
        const count = this.count();
        if (count === sent) return;
        sent = count;
        this.socket.act({ type: 'taps', round, count });
      };
      const interval = setInterval(send, SEND_MS);
      const end = setTimeout(() => {
        this.open.set(false);
        clearInterval(interval);
        send();
      }, remainingMs ?? 0);
      onCleanup(() => {
        clearInterval(interval);
        clearTimeout(end);
        this.open.set(false);
      });
    });
  }

  protected tap(event: Event): void {
    // Segurar a tecla repete o evento: só vale apertar de novo.
    if (event instanceof KeyboardEvent && event.repeat) return;
    if (this.open()) this.count.update((count) => count + 1);
  }
}
