import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Logo, Elapsed, I18n, LANGUAGE_NAMES, PlayerChip, RoomSocket } from '@muvuki/client';
import { GAMES, LANGUAGES, type GameId, type Language, type RoomView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { HistoryPanel } from './history-panel';
import { SettingsPanel } from './settings-panel';

@Component({
  selector: 'app-lobby',
  imports: [Logo, ButtonComponent, Elapsed, HistoryPanel, PlayerChip, SettingsPanel],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lobby {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly languages = LANGUAGES;
  protected readonly languageNames = LANGUAGE_NAMES;
  protected readonly games = computed(() => {
    const online = this.room().players.filter((player) => player.connected);
    return GAMES.map((game) => ({
      ...game,
      missing: Math.max(0, game.minPlayers - online.length),
      votes: online.filter((player) => player.vote === game.id).length,
    }));
  });

  protected changeLanguage(language: Language): void {
    this.socket.send({ type: 'host.language', language });
  }

  protected vote(gameId: GameId): void {
    this.socket.send({ type: 'vote', gameId });
  }

  protected ready(ready: boolean): void {
    this.socket.send({ type: 'ready', ready });
  }

  protected start(): void {
    this.socket.send({ type: 'host.start' });
  }

  protected kick(playerId: string): void {
    this.socket.send({ type: 'host.kick', playerId });
  }

  protected leave(): void {
    this.socket.send({ type: 'player.leave' });
  }
}
