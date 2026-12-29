import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RoomSocket } from './room-socket';

const ENDING_MS = 800;

/** Segundos até a próxima etapa, a partir do tempo restante que o servidor mandou. */
@Component({
  selector: 'mv-countdown',
  template: `<span role="timer" [class.urgent]="seconds() <= 5">{{ seconds() }}</span>`,
  styles: `
    span {
      color: var(--muvuki-countdown-color, var(--muvuki-accent-text));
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
  /** Um instante antes do fim: a última chance de mandar o que a pessoa já escreveu. */
  readonly ending = output();
  private isEnding = false;
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  private readonly left = computed(() => {
    const elapsed = Math.max(0, this.now() - this.socket.receivedAt());
    return Math.max(0, this.remainingMs() - elapsed);
  });
  protected readonly seconds = computed(() => Math.ceil(this.left() / 1000));

  constructor() {
    const timer = setInterval(() => {
      this.now.set(performance.now());
      const isEnding = this.left() > 0 && this.left() <= ENDING_MS;
      if (isEnding && !this.isEnding) this.ending.emit();
      this.isEnding = isEnding;
    }, 200);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
