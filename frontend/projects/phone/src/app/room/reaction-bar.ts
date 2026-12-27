import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import { REACTIONS, REACTION_GAP_MS, type Reaction } from '@muvuki/shared';

/** Reações que aparecem na TV ou, sem ela, em todos os celulares. */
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
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      justify-items: center;
    }

    button {
      padding-top: calc(var(--shy-responsive-unit) * 4);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 4);
      padding-left: calc(var(--shy-responsive-unit) * 6);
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

    img {
      display: block;
      width: calc(var(--shy-responsive-unit) * 17);
      height: calc(var(--shy-responsive-unit) * 17);
    }
  `,
  host: { role: 'group', '[attr.aria-label]': 'i18n.text().react' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReactionBar {
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly reactions = REACTIONS;
  private sentAt = 0;

  /** Segura toques seguidos: o servidor derruba quem manda mensagens demais. */
  protected react(reaction: Reaction): void {
    const now = performance.now();
    if (now - this.sentAt < REACTION_GAP_MS) return;
    this.sentAt = now;
    this.socket.send({ type: 'react', reaction });
  }
}
