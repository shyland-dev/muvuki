import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoFocus, Countdown, I18n, RoomSocket } from '@muvuki/client';
import { LIMITS, type FriendsView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

/** A escrita da pergunta. As respostas usam o controle dos jogos de escolha. */
@Component({
  selector: 'app-friends-pad',
  imports: [AutoFocus, ButtonComponent, Countdown, FormFieldComponent, FormsModule, InputComponent],
  templateUrl: './friends-pad.html',
  styles: `
    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FriendsPad {
  readonly game = input.required<FriendsView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly limits = LIMITS;
  protected readonly isSent = computed(() =>
    this.game().done.includes(this.socket.room()?.you ?? ''),
  );
  protected readonly question = signal('');
  protected readonly right = signal('');
  protected readonly wrong1 = signal('');
  protected readonly wrong2 = signal('');
  protected readonly isComplete = computed(() =>
    [this.question(), this.right(), this.wrong1(), this.wrong2()].every((text) => text.trim()),
  );
  private idea = Math.floor(Math.random() * 100);

  protected suggest(): void {
    const { friendsIdeas } = this.i18n.text();
    this.question.set(friendsIdeas[++this.idea % friendsIdeas.length]!);
  }

  /** Só some depois que o servidor aceita: respostas repetidas voltam com um aviso. */
  protected send(): void {
    if (!this.isComplete()) return;
    this.socket.act({
      type: 'about',
      question: this.question(),
      right: this.right(),
      wrong: [this.wrong1(), this.wrong2()],
    });
  }
}
