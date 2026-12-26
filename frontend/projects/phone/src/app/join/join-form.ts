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
import { AVATAR_LABELS, CLOSE_LABELS, ERROR_LABELS, RoomSocket } from '@muvuki/client';
import { AVATARS, CODE_LENGTH, LIMITS, type Avatar } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

const PROFILE_KEY = 'muvuki.profile';

@Component({
  selector: 'app-join-form',
  imports: [ButtonComponent, FormFieldComponent, FormsModule, InputComponent],
  templateUrl: './join-form.html',
  styleUrl: './join-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinForm {
  readonly code = input<string>();
  protected readonly socket = inject(RoomSocket);
  protected readonly avatars = AVATARS;
  protected readonly avatarLabels = AVATAR_LABELS;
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
    return error ? ERROR_LABELS[error] : closed ? CLOSE_LABELS[closed] : null;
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
    const name = this.name().trim();
    const avatar = this.avatar();
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, avatar }));
    } catch {
      // Armazenamento bloqueado: só não lembra do apelido na próxima vez.
    }
    this.socket.connect({
      type: 'player.join',
      code: this.roomCode().trim().toUpperCase(),
      name,
      avatar,
    });
  }
}
