import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import { CODE_LENGTH, LIMITS } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

/** Transforma esta tela no painel de uma sala criada em um aparelho. */
@Component({
  selector: 'app-show-room',
  imports: [ButtonComponent],
  template: `
    @let t = i18n.text();
    <form [class.locked]="isLocked()" (submit)="show($event, code.value, password.value)">
      <label for="code">{{ t.showRoom }}</label>
      <input
        #code
        id="code"
        type="text"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        required
        [placeholder]="t.roomCode"
        [minLength]="codeLength"
        [maxLength]="codeLength"
      />
      <input
        #password
        type="text"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        class="password"
        [hidden]="!isLocked()"
        [required]="isLocked()"
        [placeholder]="t.roomPassword"
        [attr.aria-label]="t.roomPassword"
        [maxLength]="passwordLength"
      />
      <button shyButton type="submit" variant="soft" [disabled]="socket.status() !== 'idle'">
        {{ t.showRoomNow }}
      </button>
    </form>
  `,
  styles: `
    form {
      display: grid;
      grid-template-columns: auto calc(var(--shy-responsive-unit) * 100) auto;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 8);
      font-size: calc(var(--shy-responsive-unit) * 11);
    }
    .locked {
      grid-template-columns:
        auto calc(var(--shy-responsive-unit) * 80) calc(var(--shy-responsive-unit) * 100)
        auto;
    }

    [hidden] {
      display: none;
    }

    button {
      font-size: calc(var(--shy-responsive-unit) * 11);
    }

    input {
      box-sizing: border-box;
      width: 100%;
      padding-top: calc(var(--shy-responsive-unit) * 5);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 5);
      padding-left: calc(var(--shy-responsive-unit) * 6);
      border-top-width: calc(var(--shy-responsive-unit) * 1);
      border-right-width: calc(var(--shy-responsive-unit) * 1);
      border-bottom-width: calc(var(--shy-responsive-unit) * 1);
      border-left-width: calc(var(--shy-responsive-unit) * 1);
      border-top-style: solid;
      border-right-style: solid;
      border-bottom-style: solid;
      border-left-style: solid;
      border-top-color: var(--shy-color-border-strong);
      border-right-color: var(--shy-color-border-strong);
      border-bottom-color: var(--shy-color-border-strong);
      border-left-color: var(--shy-color-border-strong);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: var(--shy-color-surface);
      color: inherit;
      font-family: inherit;
      font-size: calc(var(--shy-responsive-unit) * 10);
      text-align: center;
      text-transform: uppercase;
    }

    .password {
      text-transform: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowRoom {
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly codeLength = CODE_LENGTH;

  protected readonly passwordLength = LIMITS.passwordMax;
  /** O campo da senha só aparece depois que o servidor a pede. */
  protected readonly isLocked = signal(false);

  constructor() {
    effect(() => {
      const error = this.socket.error();
      if (error === 'password_needed' || error === 'wrong_password') this.isLocked.set(true);
    });
  }

  protected show(event: Event, code: string, password: string): void {
    event.preventDefault();
    this.socket.connect({
      type: 'screen.join',
      code: code.trim().toUpperCase(),
      password: password.trim() || undefined,
    });
  }
}
