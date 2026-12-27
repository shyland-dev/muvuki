import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  GameIcon,
  Logo,
  Elapsed,
  I18n,
  PlayerChip,
  RoomSocket,
  SpecialIcon,
  matchGame,
} from '@muvuki/client';
import {
  CHOICES,
  LIMITS,
  ROBOT_LEVELS,
  countPlayers,
  GAMES,
  GAME_TAGS,
  HOUSE,
  SPECIAL_VOTES,
  TAGS_OF,
  TEAMS,
  type GameTag,
  type RobotLevel,
  type RoomView,
  type Team,
  type Vote,
} from '@muvuki/shared';
import { ButtonComponent, InputComponent } from '@shyland-dev/ui';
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
    FormsModule,
    HistoryPanel,
    HousePanel,
    InputComponent,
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
  protected readonly teams = TEAMS;
  protected readonly robotLevels = ROBOT_LEVELS;
  protected readonly maxPlayers = LIMITS.playersPerRoom;
  /** Sem painel, só os jogos que cabem no aparelho. */
  protected readonly games = computed(() => {
    const [tag, size, search] = [this.tag(), this.size(), this.search().trim()];
    const byTag = GAMES.filter(({ id }) => !tag || TAGS_OF[id].includes(tag));
    // Quem bate pelo nome vem antes de quem bate só pela descrição.
    const found = search
      ? ([2, 1] as const).flatMap((rank) =>
          byTag.filter(({ id }) => matchGame(id, search) === rank),
        )
      : byTag;
    return this.tally(found).filter(
      ({ minPlayers, missing, questions }) =>
        size === 'all' || (size === 'now' ? !missing && !questions : minPlayers === size),
    );
  });
  protected readonly search = signal('');
  protected readonly tags = [null, ...GAME_TAGS] as const;
  protected readonly tag = signal<GameTag | null>(null);
  /** Pelo mínimo de jogadores ou só os que cabem em quem está na sala. */
  protected readonly sizes = [
    'all' as const,
    'now' as const,
    ...[...new Set(GAMES.map((game) => game.minPlayers))].sort((a, b) => a - b),
  ];
  protected readonly size = signal<'all' | 'now' | number>('all');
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
