import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AutoFocus,
  Countdown,
  DOUBLE_TAP_MS,
  I18n,
  PlayerChip,
  RoomSocket,
  resetOn,
} from '@muvuki/client';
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
    NgTemplateOutlet,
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
  /** Só os temas com alguma resposta. */
  protected readonly topics = computed(() =>
    this.game()
      .topics.map((topic, index) => ({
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
      }))
      .filter(({ entries }) => entries.length),
  );
  /** O tema em conferência, no ritmo de cada pessoa. Quem recarrega depois de terminar volta ao último. */
  protected readonly step = resetOn(
    () => this.stage(),
    () => (this.isDone() ? Math.max(0, this.topics().length - 1) : 0),
  );
  protected readonly isLast = computed(() => this.step() >= this.topics().length - 1);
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

  private readonly stage = computed(() => `${this.game().round}-${this.game().phase}`);
  private movedAt = 0;

  constructor() {
    // O toque que fecha uma etapa também não pode valer na seguinte.
    effect(() => {
      this.stage();
      this.movedAt = performance.now();
    });
  }

  /** Avançar e terminar ficam no mesmo lugar: um toque duplo não pula um tema nem termina sem querer. */
  private isDoubleTap(): boolean {
    return performance.now() - this.movedAt < DOUBLE_TAP_MS;
  }

  protected move(by: number): void {
    if (this.isDoubleTap()) return;
    this.movedAt = performance.now();
    this.step.update((step) => step + by);
    scrollTo({ top: 0, behavior: 'instant' });
  }

  protected next(): void {
    if (!this.isLast()) this.move(1);
    else if (!this.isDoubleTap()) this.socket.act({ type: 'seen' });
  }
}
