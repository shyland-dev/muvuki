import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '@muvuki/client';
import { LIMITS, ROOM_ACCESS, type RoomAccess } from '@muvuki/shared';
import { FormFieldComponent, InputComponent } from '@shyland-dev/ui';

/** Se a senha serve para a sala escolhida. */
export const isAccessReady = (access: RoomAccess, password: string) =>
  access !== 'password' || password.trim().length >= LIMITS.passwordMin;

/** Quem pode encontrar a sala: só com o código, qualquer um ou quem tiver a senha. */
@Component({
  selector: 'app-access-picker',
  imports: [FormFieldComponent, FormsModule, InputComponent],
  template: `
    @let t = i18n.text();
    <fieldset>
      <legend>{{ t.whoJoins }}</legend>
      <div class="kinds">
        @for (kind of kinds; track kind) {
          <button
            type="button"
            class="option"
            [attr.data-testid]="'access-' + kind"
            [attr.aria-pressed]="kind === access()"
            (click)="access.set(kind)"
          >
            {{ t.access[kind].name }}
          </button>
        }
      </div>
      <p>{{ t.access[access()].hint }}</p>
    </fieldset>
    @if (access() === 'password') {
      <shy-form-field [label]="t.roomPassword" [hint]="t.roomPasswordHint(min)">
        <input
          shyInput
          name="password"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          [ngModelOptions]="{ standalone: true }"
          [maxlength]="max"
          [ngModel]="password()"
          (ngModelChange)="password.set($event)"
        />
      </shy-form-field>
    }
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 5);
    }

    fieldset {
      min-width: 0;
      margin-right: 0;
      margin-left: 0;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
    }

    legend {
      margin-bottom: calc(var(--shy-responsive-unit) * 4);
    }

    .kinds {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }

    .option {
      padding-right: calc(var(--shy-responsive-unit) * 3);
      padding-left: calc(var(--shy-responsive-unit) * 3);
      text-align: center;
    }

    p {
      margin-top: calc(var(--shy-responsive-unit) * 4);
      margin-bottom: 0;
      color: var(--shy-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessPicker {
  readonly access = model.required<RoomAccess>();
  readonly password = model.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly kinds = ROOM_ACCESS;
  protected readonly min = LIMITS.passwordMin;
  protected readonly max = LIMITS.passwordMax;
  readonly isReady = computed(() => isAccessReady(this.access(), this.password()));
}
