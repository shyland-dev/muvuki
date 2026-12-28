import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RoomSocket } from './room-socket';

/** 65 s vira "1:05"; a partir de uma hora, "1:00:05". */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const [hours, minutes, seconds] = [
    Math.floor(total / 3600),
    Math.floor(total / 60) % 60,
    total % 60,
  ];
  const two = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** Tempo decorrido ou, com `countdown`, restante, a partir do que o servidor mandou. */
@Component({
  selector: 'mv-elapsed',
  template: `<span role="timer">{{ text() }}</span>`,
  styles: `
    span {
      font-variant-numeric: tabular-nums;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Elapsed {
  readonly ms = input.required<number>();
  readonly countdown = input(false, { transform: booleanAttribute });
  /** Momento em que `ms` valia. Sem ele, o do último estado da sala. */
  readonly since = input<number>();
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  protected readonly text = computed(() => {
    const elapsed = Math.max(0, this.now() - (this.since() ?? this.socket.receivedAt()));
    return formatDuration(Math.max(0, this.ms() + (this.countdown() ? -elapsed : elapsed)));
  });

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), 250);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
