import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, RoomSocket, deviceKey } from '@muvuki/client';
import { AVATARS, CODE_LENGTH, LIMITS, type Avatar, type RoomAccess } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

import { SiteHeader } from '../site-header';
import { AccessPicker, isAccessReady } from './access-picker';
import { loadPerson, savePerson } from './person';

@Component({
  selector: 'app-join-form',
  imports: [
    AccessPicker,
    ButtonComponent,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    SiteHeader,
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
  private readonly typedCode = computed(() => this.roomCode().trim().toUpperCase());
  protected readonly name = signal('');
  protected readonly avatar = signal<Avatar>(AVATARS[Math.floor(Math.random() * AVATARS.length)]!);
  protected readonly passwordLength = LIMITS.passwordMax;
  protected readonly access = signal<RoomAccess>('code');
  /** A da sala nova ou a da sala em que se quer entrar. */
  protected readonly password = signal('');
  /** Quem vem da lista já sabe que a sala tem senha. Pelo código, só depois que o servidor avisa. */
  private readonly lockedCode = signal('');
  protected readonly isLocked = computed(
    () => !!this.lockedCode() && this.lockedCode() === this.typedCode(),
  );
  protected readonly valid = computed(
    () =>
      this.roomCode().trim().length === CODE_LENGTH &&
      !!this.name().trim() &&
      isAccessReady(this.isLocked() ? 'password' : 'code', this.password()),
  );
  protected readonly canCreate = computed(
    () => !!this.name().trim() && isAccessReady(this.access(), this.password()),
  );
  protected readonly notice = computed(() => {
    const error = this.socket.error();
    const closed = this.socket.closed();
    return error ? this.i18n.text().errors[error] : closed ? this.i18n.text().closed[closed] : null;
  });

  constructor() {
    effect(() => {
      const code = this.code()?.toUpperCase() ?? '';
      this.roomCode.set(code);
      if (history.state?.locked === true) this.lockedCode.set(code);
    });
    effect(() => {
      const error = this.socket.error();
      if (error === 'password_needed' || error === 'wrong_password')
        this.lockedCode.set(untracked(this.typedCode));
    });
    const person = loadPerson();
    if (person) {
      this.name.set(person.name);
      this.avatar.set(person.avatar);
    }
    // Trocar de página pelo menu não apaga o que a pessoa já escolheu.
    inject(DestroyRef).onDestroy(() => {
      const name = this.name().trim();
      if (name) savePerson({ name, avatar: this.avatar() });
    });
  }

  protected join(): void {
    if (!this.valid()) return;
    const code = this.typedCode();
    const password = this.isLocked() ? this.password().trim() : undefined;
    this.socket.connect({ type: 'player.join', code, password, ...this.saveProfile() });
  }

  protected create(): void {
    if (!this.canCreate()) return;
    const access = this.access();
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
    savePerson({ name, avatar });
    return { name, avatar, key: deviceKey() };
  }
}
