import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, TuneScale } from '@muvuki/client';
import { LIMITS, type TuneView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-tune-pad',
  imports: [
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
    TuneScale,
  ],
  templateUrl: './tune-pad.html',
  styleUrl: './tune-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TunePad {
  readonly game = input.required<TuneView>();
  protected readonly i18n = inject(I18n);
  protected readonly maxLength = LIMITS.clueLength;
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isGuide = computed(() => this.game().guideId === this.you());
  protected readonly isDone = computed(() => this.game().done.includes(this.you()));
  protected readonly entry = computed(() =>
    this.game().result?.entries.find((entry) => entry.playerId === this.you()),
  );
  private readonly round = computed(() => this.game().round);
  /** Esvaziam a cada rodada. */
  protected readonly clue = linkedSignal({ source: this.round, computation: () => '' });
  protected readonly value = linkedSignal<number, number | null>({
    source: this.round,
    computation: () => null,
  });

  protected sendClue(): void {
    const text = this.clue().trim();
    if (text) this.socket.act({ type: 'clue', text });
  }

  /** Ao soltar: o painel mostra a marca enquanto o grupo conversa. */
  protected mark(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.value.set(value);
    this.socket.act({ type: 'guess', value });
  }

  protected confirm(): void {
    this.socket.act({ type: 'seen' });
  }
}
