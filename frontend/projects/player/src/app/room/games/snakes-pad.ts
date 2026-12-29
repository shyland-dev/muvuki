import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, RoomSocket, SnakesArena, isTyping } from '@muvuki/client';
import type { SnakesView } from '@muvuki/shared';

@Component({
  selector: 'app-snakes-pad',
  imports: [Countdown, SnakesArena],
  templateUrl: './snakes-pad.html',
  styleUrl: './snakes-pad.scss',
  host: {
    '(window:keydown.arrowup)': 'turn(0, $event)',
    '(window:keydown.arrowright)': 'turn(1, $event)',
    '(window:keydown.arrowdown)': 'turn(2, $event)',
    '(window:keydown.arrowleft)': 'turn(3, $event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnakesPad {
  readonly game = input.required<SnakesView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => {
    const id = this.socket.room()?.you;
    return this.game().snakes.findIndex(({ playerId }) => playerId === id);
  });
  protected readonly snake = computed(() => this.game().snakes[this.you()]);
  protected readonly paths = computed(() =>
    this.game().snakes.map(({ path, place }) => (place && place > 1 ? [] : path)),
  );
  protected readonly colors = computed(() =>
    this.game().snakes.map(({ playerId }) => this.socket.colorOf(playerId)),
  );
  /** A mesma seta, girada para cada lado. */
  protected readonly headings = [0, 1, 2, 3] as const;

  protected turn(option: number, event: Event): void {
    if (this.snake()?.place !== null || this.game().phase === 'reveal' || isTyping(event)) return;
    event.preventDefault();
    // Uma seta presa repete sem parar e passaria do limite de mensagens.
    if ((event as KeyboardEvent).repeat) return;
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
