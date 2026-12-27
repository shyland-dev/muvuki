import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Logo, I18n, RoomSocket } from '@muvuki/client';
import { AVATARS, CODE_LENGTH, LIMITS, type Avatar } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

const PROFILE_KEY = 'muvuki.profile';

@Component({
  selector: 'app-join-form',
  imports: [Logo, ButtonComponent, FormFieldComponent, FormsModule, InputComponent, RouterLink],
  templateUrl: './join-form.html',
  styleUrl: './join-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinForm {
  readonly code = input<string>();
  /** Só cria a sala: não pede código nem repete a escolha. */
  readonly isNew = input(false);
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly avatars = AVATARS;
  protected readonly codeLength = CODE_LENGTH;
  protected readonly nameLength = LIMITS.nameLength;
  protected readonly roomCode = signal('');
  protected readonly name = signal('');
  protected readonly avatar = signal<Avatar>(AVATARS[Math.floor(Math.random() * AVATARS.length)]!);
  protected readonly valid = computed(
    () => this.roomCode().trim().length === CODE_LENGTH && !!this.name().trim(),
  );
  protected readonly notice = computed(() => {
    const error = this.socket.error();
    const closed = this.socket.closed();
    return error ? this.i18n.text().errors[error] : closed ? this.i18n.text().closed[closed] : null;
  });

  constructor() {
    effect(() => this.roomCode.set(this.code()?.toUpperCase() ?? ''));
    try {
      const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null') as {
        name: string;
        avatar: Avatar;
      } | null;
      if (profile) {
        this.name.set(profile.name);
        if (AVATARS.includes(profile.avatar)) this.avatar.set(profile.avatar);
      }
    } catch {
      // Sem perfil guardado: começa em branco.
    }
  }

  protected join(): void {
    if (!this.valid()) return;
    const code = this.roomCode().trim().toUpperCase();
    this.socket.connect({ type: 'player.join', code, ...this.saveProfile() });
  }

  protected create(): void {
    if (!this.name().trim()) return;
    this.socket.connect({
      type: 'room.create',
      ...this.saveProfile(),
      language: this.i18n.language(),
      seen: this.socket.seenQuestions(),
      house: this.socket.houseQuestions(),
    });
  }

  private saveProfile(): { name: string; avatar: Avatar } {
    const name = this.name().trim();
    const avatar = this.avatar();
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, avatar }));
    } catch {
      // Armazenamento bloqueado: só não lembra do apelido na próxima vez.
    }
    return { name, avatar };
  }
}
