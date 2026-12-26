import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RoomSocket } from './room-socket';

/** Segundos até a próxima etapa, a partir do tempo restante que o servidor mandou. */
@Component({
  selector: 'mv-countdown',
  template: `<span role="timer" [class.urgent]="seconds() <= 5">{{ seconds() }}</span>`,
  styles: `
    span {
      color: var(--muvuki-countdown-color, var(--muvuki-accent-400));
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .urgent {
      display: inline-block;
      animation-name: muvuki-pulse;
      animation-duration: 1000ms;
      animation-iteration-count: infinite;
      color: var(--muvuki-countdown-color, var(--shy-color-primary-text));
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Countdown {
  readonly remainingMs = input.required<number>();
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  protected readonly seconds = computed(() => {
    const elapsed = Math.max(0, this.now() - this.socket.receivedAt());
    return Math.max(0, Math.ceil((this.remainingMs() - elapsed) / 1000));
  });

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), 200);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
