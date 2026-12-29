import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Fullscreen, I18n, RoomSocket, Sound } from '@muvuki/client';
import { REACTIONS, REACTION_GAP_MS, type Reaction } from '@muvuki/shared';

/** Reações que aparecem no painel ou, sem ele, em todos os aparelhos. */
@Component({
  selector: 'app-reaction-bar',
  template: `
    @for (reaction of reactions; track reaction) {
      <button
        type="button"
        [attr.aria-label]="i18n.text().reactions[reaction]"
        (click)="react(reaction)"
      >
        <img alt="" [src]="'reactions/' + reaction + '.svg'" />
      </button>
    }
    @if (!socket.hasScreen()) {
      <button
        type="button"
        data-testid="sound"
        [attr.aria-label]="i18n.text().sound"
        [attr.aria-pressed]="sound.isOn()"
        (click)="sound.toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />
          <path
            [attr.d]="
              sound.isOn()
                ? 'M16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13'
                : 'M16.5 9.5l5 5M21.5 9.5l-5 5'
            "
          />
        </svg>
      </button>
    }
    @if (fullscreen.isSupported) {
      <button
        type="button"
        data-testid="fullscreen"
        [attr.aria-label]="i18n.text().fullscreen"
        [attr.aria-pressed]="fullscreen.isOn()"
        (click)="toggleFullscreen($event)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            [attr.d]="
              fullscreen.isOn()
                ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'
                : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'
            "
          />
        </svg>
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      align-items: center;
      justify-items: center;
    }

    button {
      padding-top: calc(var(--shy-responsive-unit) * 4);
      padding-right: calc(var(--shy-responsive-unit) * 2);
      padding-bottom: calc(var(--shy-responsive-unit) * 4);
      padding-left: calc(var(--shy-responsive-unit) * 2);
      border-top-width: 0;
      border-right-width: 0;
      border-bottom-width: 0;
      border-left-width: 0;
      background-color: transparent;
      touch-action: manipulation;
      transition-property: transform;
      transition-duration: 120ms;
    }

    button:active {
      transform: scale(1.3);
    }

    img,
    svg {
      display: block;
      width: calc(var(--shy-responsive-unit) * 17);
      height: calc(var(--shy-responsive-unit) * 17);
    }

    svg {
      color: var(--shy-color-text-muted);
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }

    [aria-pressed='true'] svg {
      color: var(--muvuki-accent-text);
    }
  `,
  host: { role: 'group', '[attr.aria-label]': 'i18n.text().react' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReactionBar {
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly sound = inject(Sound);
  protected readonly fullscreen = inject(Fullscreen);
  protected readonly reactions = REACTIONS;
  private sentAt = 0;

  /** Sem propagar: a página entraria em tela cheia de novo com o mesmo toque. */
  protected toggleFullscreen(event: Event): void {
    event.stopPropagation();
    this.fullscreen.toggle();
  }

  /** Segura toques seguidos: o servidor derruba quem manda mensagens demais. */
  protected react(reaction: Reaction): void {
    const now = performance.now();
    if (now - this.sentAt < REACTION_GAP_MS) return;
    this.sentAt = now;
    this.socket.send({ type: 'react', reaction });
  }
}
