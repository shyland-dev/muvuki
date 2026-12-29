import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Countdown,
  Drawing,
  I18n,
  PlayerChip,
  RoomSocket,
  WordHistory,
  AutoFocus,
} from '@muvuki/client';
import { LIMITS, type DrawView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';
import { SketchPad } from './sketch-pad';

@Component({
  selector: 'app-draw-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    Drawing,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
    SketchPad,
    WordHistory,
  ],
  templateUrl: './draw-pad.html',
  styleUrl: './draw-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawPad {
  readonly game = input.required<DrawView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isArtist = computed(() => this.game().artistId === this.you());
  protected readonly isSolved = computed(() => this.game().solved.includes(this.you()));
  protected readonly entry = computed(
    () => this.game().entries?.find((entry) => entry.playerId === this.you()) ?? null,
  );
  /** A resposta ao último palpite deste aparelho. */
  protected readonly lastMiss = computed(() =>
    this.game().misses.find((miss) => miss.playerId === this.you()),
  );
  protected readonly guess = signal('');
  protected readonly wordLength = LIMITS.lieLength;

  protected choose(option: number): void {
    this.socket.actOnce({ type: 'choose', round: this.game().round, option });
  }

  protected send(): void {
    const word = this.guess().trim();
    if (!word) return;
    this.socket.act({ type: 'word', word });
    this.guess.set('');
  }
}
