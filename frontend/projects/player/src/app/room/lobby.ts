import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ConfirmTap, Elapsed, I18n, Logo, PlayerChip, RoomSocket } from '@muvuki/client';
import {
  LIMITS,
  ROBOT_LEVELS,
  TEAMS,
  type RobotLevel,
  type RoomView,
  type Team,
} from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { GameBrowser } from './game-browser';
import { HistoryPanel } from './history-panel';
import { HousePanel } from './house-panel';
import { InvitePanel } from './invite-panel';
import { LightNotice } from './light-notice';
import { ReactionBar } from './reaction-bar';
import { SettingsPanel } from './settings-panel';

@Component({
  selector: 'app-lobby',
  imports: [
    ButtonComponent,
    Elapsed,
    GameBrowser,
    HistoryPanel,
    HousePanel,
    InvitePanel,
    LightNotice,
    Logo,
    PlayerChip,
    ReactionBar,
    SettingsPanel,
  ],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lobby {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly teams = TEAMS;
  protected readonly robotLevels = ROBOT_LEVELS;
  protected readonly maxPlayers = LIMITS.playersPerRoom;

  protected joinTeam(team: Team): void {
    this.socket.send({ type: 'team', team });
  }

  protected addRobot(level: RobotLevel): void {
    this.socket.send({ type: 'host.robot', level });
  }

  protected ready(ready: boolean): void {
    this.socket.sendOnce({ type: 'ready', ready });
  }

  protected start(): void {
    this.socket.sendOnce({ type: 'host.start' });
  }

  protected kick(playerId: string): void {
    this.socket.send({ type: 'host.kick', playerId });
  }

  protected openAwards(): void {
    this.socket.send({ type: 'host.awards' });
  }

  /** Tocar no nome do projeto tira a pessoa da sala: antes, uma confirmação. */
  protected readonly isLeaving = signal(false);

  protected goHome(): void {
    this.leave();
    location.assign('/');
  }

  protected readonly confirm = new ConfirmTap();

  protected leave(): void {
    this.socket.send({ type: 'player.leave' });
  }
}
