import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  Logo,
  Confetti,
  Countdown,
  EffectsMode,
  roundWinners,
  Elapsed,
  Fullscreen,
  GameIcon,
  PointParts,
  TurnFrame,
  GlobalRanking,
  Highlights,
  I18n,
  KeepAwake,
  PlayerChip,
  Reactions,
  RoomSocket,
  Sound,
  formatDuration,
  matchTotals,
  OfflinePlayers,
  StartingBar,
  TeamScores,
  UpdateNotice,
  PageVersion,
  updateKind,
  nextTournamentGame,
  standings,
  teamStandings,
} from '@muvuki/client';
import { GuideSteps } from '@muvuki/client/guide';
import { type LightReason, LIMITS, TOURNAMENT, type GameId } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { GuessStage } from './games/guess-stage';
import { GolfStage } from './games/golf-stage';
import { TrucoStage } from './games/truco-stage';
import { PokerStage } from './games/poker-stage';
import { CardStage } from './games/card-stage';
import { PresidentStage } from './games/president-stage';
import { YachtStage } from './games/yacht-stage';
import { LiarStage } from './games/liar-stage';
import { SticksStage } from './games/sticks-stage';
import { LudoStage } from './games/ludo-stage';
import { PenaltyStage } from './games/penalty-stage';
import { DonkeyStage } from './games/donkey-stage';
import { BingoStage } from './games/bingo-stage';
import { HangmanStage } from './games/hangman-stage';
import { DartsStage } from './games/darts-stage';
import { BowlingStage } from './games/bowling-stage';
import { PegsStage } from './games/pegs-stage';
import { BlackjackStage } from './games/blackjack-stage';
import { ChoiceStage } from './games/choice-stage';
import { LastCardStage } from './games/last-card-stage';
import { SequenceStage } from './games/sequence-stage';
import { WordStage } from './games/word-stage';
import { ImpostorStage } from './games/impostor-stage';
import { ReflexStage } from './games/reflex-stage';
import { StopStage } from './games/stop-stage';
import { GroupsStage } from './games/groups-stage';
import { PuzzleStage } from './games/puzzle-stage';
import { ShirtsStage } from './games/shirts-stage';
import { TalesStage } from './games/tales-stage';
import { TelephoneStage } from './games/telephone-stage';
import { TabooStage } from './games/taboo-stage';
import { BluffStage } from './games/bluff-stage';
import { MemoryStage } from './games/memory-stage';
import { TapsStage } from './games/taps-stage';
import { BombStage } from './games/bomb-stage';
import { BossStage } from './games/boss-stage';
import { EscapeStage } from './games/escape-stage';
import { TugStage } from './games/tug-stage';
import { TycoonStage } from './games/tycoon-stage';
import { AuctionStage } from './games/auction-stage';
import { DetectiveStage } from './games/detective-stage';
import { TreasureStage } from './games/treasure-stage';
import { DominoStage } from './games/domino-stage';
import { RaceStage } from './games/race-stage';
import { SumoStage } from './games/sumo-stage';
import { FleetStage } from './games/fleet-stage';
import { DuelStage } from './games/duel-stage';
import { CaveStage } from './games/cave-stage';
import { ChairsStage } from './games/chairs-stage';
import { StatueStage } from './games/statue-stage';
import { CupsStage } from './games/cups-stage';
import { SlapStage } from './games/slap-stage';
import { MinesStage } from './games/mines-stage';
import { DotsStage } from './games/dots-stage';
import { SnakesStage } from './games/snakes-stage';
import { GreedStage } from './games/greed-stage';
import { TrumpsStage } from './games/trumps-stage';
import { LettersStage } from './games/letters-stage';
import { BridgeStage } from './games/bridge-stage';
import { UniqueStage } from './games/unique-stage';
import { RpsStage } from './games/rps-stage';
import { SpiesStage } from './games/spies-stage';
import { ShipStage } from './games/ship-stage';
import { MazeStage } from './games/maze-stage';
import { SilentStage } from './games/silent-stage';
import { PairsStage } from './games/pairs-stage';
import { ConquestStage } from './games/conquest-stage';
import { DefuseStage } from './games/defuse-stage';
import { TuneStage } from './games/tune-stage';
import { DrawStage } from './games/draw-stage';
import { FriendsStage } from './games/friends-stage';
import { Lobby } from './lobby';
import { ChatFeed } from './chat-feed';
import { ShowRoom } from './show-room';

/** Tempo do aviso de que as animações saíram sozinhas. */
const LIGHT_NOTICE_MS = 15_000;

@Component({
  selector: 'app-room',
  imports: [
    ChatFeed,
    GameIcon,
    Logo,
    ButtonComponent,
    BlackjackStage,
    DonkeyStage,
    BingoStage,
    HangmanStage,
    DartsStage,
    BowlingStage,
    PegsStage,
    LudoStage,
    PenaltyStage,
    CardStage,
    PresidentStage,
    YachtStage,
    LiarStage,
    SticksStage,
    TrucoStage,
    GolfStage,
    PokerStage,
    BluffStage,
    StopStage,
    GroupsStage,
    PuzzleStage,
    ShirtsStage,
    TalesStage,
    TelephoneStage,
    TabooStage,
    MemoryStage,
    TapsStage,
    BombStage,
    BossStage,
    TugStage,
    TycoonStage,
    AuctionStage,
    DetectiveStage,
    TreasureStage,
    DominoStage,
    RaceStage,
    SumoStage,
    FleetStage,
    DuelStage,
    CaveStage,
    ChairsStage,
    StatueStage,
    CupsStage,
    SlapStage,
    MinesStage,
    DotsStage,
    SnakesStage,
    GreedStage,
    TrumpsStage,
    LettersStage,
    BridgeStage,
    UniqueStage,
    RpsStage,
    SpiesStage,
    ShipStage,
    MazeStage,
    SilentStage,
    PairsStage,
    PointParts,
    TurnFrame,
    ConquestStage,
    EscapeStage,
    DefuseStage,
    TuneStage,
    DrawStage,
    FriendsStage,
    ChoiceStage,
    Confetti,
    Countdown,
    Elapsed,
    GuideSteps,
    GlobalRanking,
    Highlights,
    LastCardStage,
    SequenceStage,
    WordStage,
    GuessStage,
    ImpostorStage,
    Lobby,
    PlayerChip,
    Reactions,
    ReflexStage,
    OfflinePlayers,
    ShowRoom,
    StartingBar,
    TeamScores,
    UpdateNotice,
  ],
  templateUrl: './room.html',
  styleUrl: './room.scss',
  host: { '[class.crowd]': 'isCrowd()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomPage {
  /** Endereço completo: dentro de uma variável de CSS, o relativo partiria do arquivo de estilos. */
  protected iconOf(id: GameId): string {
    return `url("${new URL(`games/${id}.svg`, document.baseURI).href}")`;
  }

  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly sound = inject(Sound);
  private readonly version = inject(PageVersion);
  protected readonly effects = inject(EffectsMode);
  protected readonly notice = computed(() => {
    const closed = this.socket.closed();
    const error = this.socket.error();
    return closed ? this.i18n.text().closed[closed] : error ? this.i18n.text().errors[error] : null;
  });
  protected readonly updateKind = computed(() =>
    updateKind(this.socket.room(), this.version.isStale()),
  );
  protected readonly formatDuration = formatDuration;
  protected readonly totals = computed(() => matchTotals(this.socket.room()?.match?.rounds ?? []));
  protected readonly standings = computed(() => standings(this.socket.room()));
  protected readonly hasTeams = computed(() => teamStandings(this.standings()).length > 0);
  /** Muita gente: as listas ficam mais compactas. */
  protected readonly isCrowd = computed(
    () => (this.socket.room()?.players.length ?? 0) > LIMITS.crowd,
  );
  /** Quantos da plateia já apostaram. */
  protected readonly bets = computed(
    () => this.socket.room()?.audience.filter((person) => person.hasPicked).length ?? 0,
  );
  /** Quantos já tocaram em "Continuar" na revelação. Nulo antes do primeiro toque. */
  protected readonly keepGoing = computed(() => {
    const room = this.socket.room();
    if (room?.game?.phase !== 'reveal') return null;
    const people = room.players.filter(({ connected, robot }) => connected && robot === null);
    const ready = people.filter((player) => player.ready).length;
    return ready ? this.i18n.text().keepGoingCount(ready, people.length) : null;
  });
  /** Quem votou para jogar de novo. */
  protected readonly again = computed(
    () => this.socket.room()?.players.filter((player) => player.again) ?? [],
  );
  protected readonly hasOffline = computed(
    () => !!this.socket.room()?.players.some(({ connected }) => !connected),
  );
  protected readonly firstPlace = computed(() => this.i18n.number(TOURNAMENT.firstPlace));
  protected readonly nextTournamentGame = nextTournamentGame;
  /** Quem está em primeiro no torneio. */
  protected readonly winners = computed(() =>
    this.standings().filter((player) => player.position === 1 && player.score > 0),
  );

  protected readonly cheers = computed(() => roundWinners(this.socket.room()));
  /** O aviso de que as animações saíram sozinhas, por um instante. */
  protected readonly lightNotice = signal<LightReason | null>(null);

  /** Sala assistida de dentro de um aparelho: sem som, tela cheia nem sessão próprios. */
  protected readonly watched = inject(ActivatedRoute).snapshot.paramMap.get('code');

  constructor() {
    if (this.watched) {
      this.socket.watch(this.watched);
      return;
    }
    this.shareEffects();
    inject(KeepAwake);
    const fullscreen = inject(Fullscreen);
    // O primeiro toque ou tecla põe a página em tela cheia: some a barra do navegador e o vídeo do `KeepAwake` cobre a tela.
    for (const event of ['click', 'keydown'])
      document.addEventListener(event, () => fullscreen.enter(), { once: true });
    if (this.socket.session()) this.socket.connect();
  }

  /** A escolha do dono vale para o painel, e o que o automático decide volta para o dono. */
  private shareEffects(): void {
    const choice = computed(() => this.socket.room()?.settings.effects);
    const isOnline = computed(() => this.socket.status() === 'online');
    effect(() => {
      const value = choice();
      if (value) untracked(() => this.effects.choose(value));
    });
    effect((onCleanup) => {
      const reason = this.effects.reason();
      if (!isOnline()) return;
      this.socket.send({ type: 'screen.light', reason });
      this.lightNotice.set(reason);
      const timer = setTimeout(() => this.lightNotice.set(null), LIGHT_NOTICE_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected create(): void {
    this.socket.connect({
      type: 'screen.create',
      language: this.i18n.language(),
      effects: this.effects.choice(),
      seen: this.socket.seenQuestions(),
      house: this.socket.houseQuestions(),
    });
  }

  protected points(playerId: string): number {
    return (
      this.socket.room()?.results?.scores.find((entry) => entry.playerId === playerId)?.points ?? 0
    );
  }
}
