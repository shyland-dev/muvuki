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
import { Logo, I18n, RoomSocket, deviceKey } from '@muvuki/client';
import { AVATARS, CODE_LENGTH, LIMITS, type Avatar, type RoomAccess } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

import { AccessPicker, isAccessReady } from './access-picker';

const PROFILE_KEY = 'muvuki.profile';

@Component({
  selector: 'app-join-form',
  imports: [
    AccessPicker,
    Logo,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    RouterLink,
  ],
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
  protected readonly passwordLength = LIMITS.passwordMax;
  protected readonly access = signal<RoomAccess>('code');
  /** A da sala nova ou a da sala em que se quer entrar. */
  protected readonly password = signal('');
  /** Quem vem da lista já sabe que a sala tem senha. Pelo código, só depois que o servidor avisa. */
  protected readonly isLocked = signal(history.state?.locked === true);
  protected readonly valid = computed(
    () =>
      this.roomCode().trim().length === CODE_LENGTH &&
      !!this.name().trim() &&
      isAccessReady(this.isLocked() ? 'password' : 'code', this.password()),
  );
  protected readonly canCreate = computed(
    () => !!this.name().trim() && (!this.isNew() || isAccessReady(this.access(), this.password())),
  );
  protected readonly notice = computed(() => {
    const error = this.socket.error();
    const closed = this.socket.closed();
    return error ? this.i18n.text().errors[error] : closed ? this.i18n.text().closed[closed] : null;
  });

  constructor() {
    effect(() => this.roomCode.set(this.code()?.toUpperCase() ?? ''));
    effect(() => {
      const error = this.socket.error();
      if (error === 'password_needed' || error === 'wrong_password') this.isLocked.set(true);
    });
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
    const password = this.isLocked() ? this.password().trim() : undefined;
    this.socket.connect({ type: 'player.join', code, password, ...this.saveProfile() });
  }

  protected create(): void {
    if (!this.canCreate()) return;
    const access = this.isNew() ? this.access() : 'code';
    this.socket.connect({
      type: 'room.create',
      ...this.saveProfile(),
      access,
      password: access === 'password' ? this.password().trim() : undefined,
      language: this.i18n.language(),
      seen: this.socket.seenQuestions(),
      house: this.socket.houseQuestions(),
    });
  }

  private saveProfile(): { name: string; avatar: Avatar; key: string } {
    const name = this.name().trim();
    const avatar = this.avatar();
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, avatar }));
    } catch {
      // Armazenamento bloqueado: só não lembra do apelido na próxima vez.
    }
    return { name, avatar, key: deviceKey() };
  }
}
