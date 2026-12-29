import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import { LIMITS, type ImpostorView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-impostor-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './impostor-pad.html',
  styleUrl: './impostor-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorPad {
  readonly game = input.required<ImpostorView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly clueLength = LIMITS.clueLength;
  /** Esvazia a cada dica dada. */
  protected readonly clue = resetOn(
    () => this.game().clues.length,
    () => '',
  );
  /** O segredo começa coberto: tem gente do lado. */
  protected readonly visible = signal(false);
  protected readonly done = computed(() => this.game().done.includes(this.you()));
  protected readonly others = computed(() => this.game().players.filter((id) => id !== this.you()));
  protected readonly points = computed(
    () => this.game().result?.entries.find((entry) => entry.playerId === this.you())?.points ?? 0,
  );

  protected seen(): void {
    this.visible.set(false);
    this.socket.act({ type: 'seen' });
  }

  protected sendClue(): void {
    const text = this.clue().trim();
    if (!text) return;
    this.socket.act({ type: 'clue', text });
  }

  protected accuse(playerId: string): void {
    this.socket.act({ type: 'accuse', playerId });
  }

  protected chooseWord(word: string): void {
    this.socket.act({ type: 'word', word });
  }
}
