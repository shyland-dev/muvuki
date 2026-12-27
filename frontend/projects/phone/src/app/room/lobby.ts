import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  GameIcon,
  Logo,
  Elapsed,
  I18n,
  LANGUAGE_NAMES,
  PlayerChip,
  RoomSocket,
  SpecialIcon,
} from '@muvuki/client';
import {
  CHOICES,
  LIMITS,
  ROBOT_LEVELS,
  countPlayers,
  GAMES,
  HOUSE,
  LANGUAGES,
  SPECIAL_VOTES,
  TEAMS,
  type Language,
  type RobotLevel,
  type RoomView,
  type Team,
  type Vote,
} from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { HistoryPanel } from './history-panel';
import { HousePanel } from './house-panel';
import { InvitePanel } from './invite-panel';
import { ReactionBar } from './reaction-bar';
import { SettingsPanel } from './settings-panel';

@Component({
  selector: 'app-lobby',
  imports: [
    GameIcon,
    Logo,
    ButtonComponent,
    Elapsed,
    HistoryPanel,
    HousePanel,
    InvitePanel,
    PlayerChip,
    ReactionBar,
    SettingsPanel,
    SpecialIcon,
  ],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lobby {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly languages = LANGUAGES;
  protected readonly teams = TEAMS;
  protected readonly robotLevels = ROBOT_LEVELS;
  protected readonly maxPlayers = LIMITS.playersPerRoom;
  protected readonly languageNames = LANGUAGE_NAMES;
  /** Sem TV, só os jogos que cabem no celular. */
  protected readonly games = computed(() =>
    this.tally(GAMES.filter((game) => this.room().hasScreen || !game.screenOnly)),
  );
  /** Aleatório e Torneio, separados dos jogos. */
  protected readonly specials = computed(() =>
    this.tally(SPECIAL_VOTES.map((id) => ({ ...CHOICES.find((choice) => choice.id === id)!, id }))),
  );

  protected joinTeam(team: Team): void {
    this.socket.send({ type: 'team', team });
  }

  private tally<
    T extends { readonly id: Vote; readonly minPlayers: number; readonly humansOnly?: true },
  >(choices: readonly T[]) {
    const online = this.room().players.filter((player) => player.connected);
    return choices.map((choice) => ({
      ...choice,
      missing: Math.max(0, choice.minPlayers - countPlayers(choice, online)),
      /** Perguntas da casa que ainda faltam. */
      questions: choice.id === 'house' ? Math.max(0, HOUSE.min - this.room().houseCount) : 0,
      votes: online.filter((player) => player.vote === choice.id).length,
    }));
  }

  protected changeLanguage(language: Language): void {
    this.socket.send({ type: 'host.language', language });
  }

  protected addRobot(level: RobotLevel): void {
    this.socket.send({ type: 'host.robot', level });
  }

  protected vote(choice: Vote): void {
    this.socket.send({ type: 'vote', choice });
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

  protected openAwards(): void {
    this.socket.send({ type: 'host.awards' });
  }

  protected leave(): void {
    this.socket.send({ type: 'player.leave' });
  }
}
