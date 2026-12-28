import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '@muvuki/client';
import type { RoomListing } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { SiteHeader } from '../site-header';

const REFRESH_MS = 5_000;

/** As salas que qualquer um pode encontrar, com ou sem senha. */
@Component({
  selector: 'app-rooms',
  imports: [ButtonComponent, RouterLink, SiteHeader],
  templateUrl: './rooms.html',
  styleUrl: './rooms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomsPage {
  protected readonly i18n = inject(I18n);
  /** Nulo até a primeira resposta. */
  protected readonly rooms = signal<readonly RoomListing[] | null>(null);
  protected readonly isOffline = signal(false);

  constructor() {
    const refresh = () => {
      if (document.visibilityState === 'visible') void this.load();
    };
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    });
  }

  private async load(): Promise<void> {
    try {
      const answer = await fetch('/api/rooms', { cache: 'no-store' });
      if (!answer.ok) throw new Error(String(answer.status));
      this.rooms.set(((await answer.json()) as { rooms: RoomListing[] }).rooms);
      this.isOffline.set(false);
    } catch {
      this.isOffline.set(true);
    }
  }
}
