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
  type RobotLevel,
  type RoomView,
  type Team,
  type Vote,
} from '@muvuki/shared';
import { ButtonComponent, InputComponent } from '@shyland-dev/ui';
import { GameFilters, SIZES, type SizeFilter } from './game-filters';
import { HistoryPanel } from './history-panel';
import { HousePanel } from './house-panel';
import { InvitePanel } from './invite-panel';
import { LightNotice } from './light-notice';
import { ReactionBar } from './reaction-bar';
import { SettingsPanel } from './settings-panel';

/** Se o jogo passa pelo filtro de jogadores. */
const fits = (
  game: { readonly minPlayers: number; readonly missing: number; readonly questions: number },
  size: SizeFilter,
) =>
  size === 'all' || (size === 'now' ? !game.missing && !game.questions : game.minPlayers === size);

@Component({
  selector: 'app-lobby',
  imports: [
    LightNotice,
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
    const search = this.search().trim();
    const size = this.filters.size();
    // Quem bate pelo nome vem antes de quem bate só pela descrição.
    const found = search
      ? ([2, 1] as const).flatMap((rank) =>
          this.catalog().filter(({ id }) => matchGame(id, search) === rank),
        )
      : this.catalog();
    return found.filter((game) => this.filters.hasTag(game.id) && fits(game, size));
  });
  private readonly catalog = computed(() => this.tally(GAMES));
  protected readonly search = signal('');
  protected readonly filters = inject(GameFilters);
  /** Cada opção diz quantos jogos sobram com o outro filtro como está. */
  protected readonly tags = computed(() =>
    GAME_TAGS.map((tag) => ({
      tag,
      count: this.catalog().filter(
        (game) => TAGS_OF[game.id].includes(tag) && fits(game, this.filters.size()),
      ).length,
    })),
  );
  protected readonly sizes = computed(() =>
    SIZES.map((size) => ({
      size,
      count: this.catalog().filter((game) => this.filters.hasTag(game.id) && fits(game, size))
        .length,
    })),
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

  protected sizeName(size: SizeFilter): string {
    const t = this.i18n.text();
    if (size === 'all') return t.all;
    if (size === 'now') return t.fitsNow;
    return size === 1 ? t.solo : t.minPlayers(size);
  }

  protected clearAll(): void {
    this.search.set('');
    this.filters.clear();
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

  /** Tocar no nome do projeto tira a pessoa da sala: antes, uma confirmação. */
  protected readonly isLeaving = signal(false);

  protected goHome(): void {
    this.leave();
    location.assign('/');
  }

  protected leave(): void {
    this.socket.send({ type: 'player.leave' });
  }
}
