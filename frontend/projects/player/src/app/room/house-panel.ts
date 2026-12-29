import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, RoomSocket } from '@muvuki/client';
import { HOUSE, LIMITS, type HouseQuestion } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

const EMPTY = { question: '', right: '', wrong1: '', wrong2: '', wrong3: '' };

/** O dono escreve as perguntas da casa. */
@Component({
  selector: 'app-house-panel',
  imports: [ButtonComponent, FormFieldComponent, FormsModule, InputComponent],
  templateUrl: './house-panel.html',
  styleUrl: './house-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HousePanel {
  readonly questions = input.required<readonly HouseQuestion[]>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly limits = LIMITS;
  protected readonly isFull = computed(() => this.questions().length >= HOUSE.max);
  protected readonly draft = signal(EMPTY);
  protected readonly fields = computed(() => {
    const t = this.i18n.text();
    return [
      { key: 'question', label: t.friendsQuestion, max: LIMITS.questionLength },
      { key: 'right', label: t.friendsRight, max: LIMITS.answerLength },
      { key: 'wrong1', label: `${t.houseWrong} 1`, max: LIMITS.answerLength },
      { key: 'wrong2', label: `${t.houseWrong} 2`, max: LIMITS.answerLength },
      { key: 'wrong3', label: `${t.houseWrong} 3`, max: LIMITS.answerLength },
    ] as const;
  });
  protected readonly isComplete = computed(() =>
    Object.values(this.draft()).every((text) => text.trim()),
  );
  protected readonly error = computed(() =>
    this.socket.error() === 'answers_repeat' ? this.i18n.text().errors.answers_repeat : null,
  );

  constructor() {
    // Só limpa depois que o servidor aceita: respostas repetidas voltam com um aviso.
    let count = -1;
    effect(() => {
      const { length } = this.questions();
      if (count >= 0 && length > count) untracked(() => this.draft.set(EMPTY));
      count = length;
    });
  }

  protected change(key: keyof typeof EMPTY, value: string): void {
    this.draft.update((draft) => ({ ...draft, [key]: value }));
  }

  protected add(): void {
    if (!this.isComplete()) return;
    const { question, right, wrong1, wrong2, wrong3 } = this.draft();
    this.socket.sendOnce({
      type: 'host.addQuestion',
      question: { question, right, wrong: [wrong1, wrong2, wrong3] },
    });
  }

  protected remove(index: number): void {
    this.socket.sendOnce({ type: 'host.removeQuestion', index });
  }
}
