import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import { LIMITS, type StopView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-stop-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './stop-pad.html',
  styleUrl: './stop-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StopPad {
  readonly game = input.required<StopView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly maxLength = LIMITS.stopLength;
  protected readonly answers = resetOn(
    () => this.game().round,
    () => this.game().topics.map((_, index) => this.game().yourAnswers[index] ?? ''),
  );
  protected readonly isDone = computed(() => this.game().done.includes(this.you()));
  protected readonly canStop = computed(() => this.answers().every((text) => this.fits(text)));
  protected readonly topics = computed(() =>
    this.game().topics.map((topic, index) => ({
      topic,
      entries: this.game().entries.flatMap((entry, option) =>
        entry.topic === index
          ? [
              {
                ...entry,
                option,
                isYours: entry.authors.includes(this.you()),
                isRejected: entry.rejections.includes(this.you()),
              },
            ]
          : [],
      ),
    })),
  );
  protected readonly points = computed(
    () => this.game().scores?.find((entry) => entry.playerId === this.you())?.points ?? null,
  );
  private draft: ReturnType<typeof setTimeout> | undefined;

  protected fits(text: string): boolean {
    return text.trim().normalize('NFD')[0]?.toUpperCase() === this.game().letter;
  }

  /** O rascunho segue sozinho: quando alguém grita "Stop!", vale o que já estava escrito. */
  protected write(index: number, text: string): void {
    this.answers.update((answers) => answers.map((old, i) => (i === index ? text : old)));
    clearTimeout(this.draft);
    this.draft = setTimeout(() => this.send(false), 300);
  }

  protected send(stop: boolean): void {
    clearTimeout(this.draft);
    const { phase, round } = this.game();
    if (phase === 'writing')
      this.socket.act({ type: 'answers', round, values: this.answers(), stop });
  }

  protected reject(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }

  protected finish(): void {
    this.socket.act({ type: 'seen' });
  }
}
