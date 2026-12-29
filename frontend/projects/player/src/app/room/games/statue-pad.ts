import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  effect,
  untracked,
} from '@angular/core';
import { Countdown, I18n, RoomSocket, StatueTrack } from '@muvuki/client';
import type { StatueView } from '@muvuki/shared';

@Component({
  selector: 'app-statue-pad',
  imports: [Countdown, StatueTrack],
  templateUrl: './statue-pad.html',
  styleUrl: './statue-pad.scss',
  // Soltar fora do botão, ou sair da página, também para.
  host: {
    '(window:pointerup)': 'stop()',
    '(window:pointercancel)': 'stop()',
    '(window:blur)': 'stop()',
    '(window:keyup)': 'stop()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatuePad {
  readonly game = input.required<StatueView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly runner = computed(() =>
    this.game().runners.find(({ playerId }) => playerId === this.socket.room()?.you),
  );
  private isHolding = false;

  constructor() {
    // Quem foi pego e continua segurando volta a correr na luz verde seguinte.
    effect(() => {
      const runner = this.runner();
      if (this.game().phase !== 'green' || !this.isHolding) return;
      if (runner?.place === null && !runner.running) untracked(() => this.send(1));
    });
  }

  protected run(event: Event): void {
    event.preventDefault();
    if (this.isHolding || this.runner()?.place !== null) return;
    this.isHolding = true;
    this.send(1);
  }

  protected stop(): void {
    if (!this.isHolding) return;
    this.isHolding = false;
    this.send(0);
  }

  private send(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
