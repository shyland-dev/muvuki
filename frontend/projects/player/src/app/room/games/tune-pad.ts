import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  DestroyRef,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, TuneScale, AutoFocus } from '@muvuki/client';
import { LIMITS, type TuneView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

const SEND_MS = 200;
const MIDDLE = 50;

@Component({
  selector: 'app-tune-pad',
  imports: [
    AutoFocus,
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

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected sendClue(): void {
    const text = this.clue().trim();
    if (text) this.socket.act({ type: 'clue', text });
  }

  /** O painel mostra a marca enquanto o grupo conversa. Uma seta presa muda muitas vezes: vale a última. */
  protected mark(event: Event): void {
    this.value.set(Number((event.target as HTMLInputElement).value));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sendMark(), SEND_MS);
  }

  /** O meio também é uma resposta, mesmo sem mexer na marca. */
  protected confirm(): void {
    this.sendMark();
    this.socket.act({ type: 'seen' });
  }

  private sendMark(): void {
    clearTimeout(this.timer);
    if (this.game().phase === 'guessing')
      this.socket.act({ type: 'guess', value: this.value() ?? MIDDLE });
  }
}
