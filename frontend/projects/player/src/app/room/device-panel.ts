import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EffectsMode, I18n, RoomSocket, SOUND_PARTS, Sound } from '@muvuki/client';
import { EFFECT_CHOICES } from '@muvuki/shared';
import { ThemeToggleComponent } from '@shyland-dev/ui';

/** Ajustes que valem só neste aparelho: animações, reações e, sem painel, o som. */
@Component({
  selector: 'app-device-panel',
  imports: [ThemeToggleComponent],
  template: `
    @let t = i18n.text();
    <p>{{ t.deviceText }}</p>
    <strong>{{ t.theme.group }}</strong>
    <shy-theme-toggle data-testid="theme" [labels]="t.theme" />
    <strong id="device-effects">{{ t.effects }}</strong>
    <div class="effect-choices" role="group" aria-labelledby="device-effects">
      @for (choice of effectChoices; track choice) {
        <button
          type="button"
          class="option"
          [attr.data-testid]="'effects-' + choice"
          [attr.aria-pressed]="effects.choice() === choice"
          (click)="effects.choose(choice)"
        >
          {{ t.effectChoices[choice] }}
        </button>
      }
    </div>
    <button
      type="button"
      class="option switch"
      role="switch"
      data-testid="reactions"
      [attr.aria-checked]="socket.showsReactions()"
      (click)="socket.toggleReactions()"
    >
      <span>{{ t.reactionsHere }}</span>
      <span class="track" [class.on]="socket.showsReactions()"></span>
    </button>
    @if (!socket.hasScreen()) {
      <button
        type="button"
        class="option switch"
        role="switch"
        data-testid="device-sound"
        [attr.aria-checked]="sound.isOn()"
        (click)="sound.toggle()"
      >
        <span>{{ t.sound }}</span>
        <span class="track" [class.on]="sound.isOn()"></span>
      </button>
      @if (sound.isOn()) {
        @for (part of soundParts; track part) {
          <!-- O que o dono desligou na sala não liga aqui. -->
          @if (socket.room()?.settings?.options?.[part]) {
            <button
              type="button"
              class="option switch"
              role="switch"
              [attr.data-testid]="'device-' + part"
              [attr.aria-checked]="sound.parts()[part]"
              (click)="sound.togglePart(part)"
            >
              <span>{{ t.options[part] }}</span>
              <span class="track" [class.on]="sound.parts()[part]"></span>
            </button>
          }
        }
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      padding-top: calc(var(--shy-responsive-unit) * 5);
      padding-bottom: calc(var(--shy-responsive-unit) * 5);
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior-y: contain;
    }

    p {
      margin-top: 0;
      margin-bottom: 0;
      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 7.5);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevicePanel {
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly effects = inject(EffectsMode);
  protected readonly sound = inject(Sound);
  protected readonly effectChoices = EFFECT_CHOICES;
  protected readonly soundParts = SOUND_PARTS;
}
