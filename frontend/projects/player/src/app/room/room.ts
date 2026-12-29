import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  untracked,
  DestroyRef,
} from '@angular/core';
import {
  Confetti,
  Countdown,
  Elapsed,
  GameIcon,
  Fullscreen,
  TurnFrame,
  GlobalRanking,
  Highlights,
  I18n,
  KeepAwake,
  MatchScores,
  PlayerChip,
  Reactions,
  RoomSocket,
  isSpectating,
  formatDuration,
  StartingBar,
  TeamScores,
  nextTournamentGame,
  roundWinners,
  standings,
  ConfirmTap,
} from '@muvuki/client';
import { SEAT_MS, TOURNAMENT, type EffectChoice, type OptionKey } from '@muvuki/shared';
import { Router } from '@angular/router';
import { ButtonComponent } from '@shyland-dev/ui';
import { JoinForm } from '../join/join-form';
import { ChatNotice } from './chat-notice';
import { GuessPad } from './games/guess-pad';
import { GolfPad } from './games/golf-pad';
import { TrucoPad } from './games/truco-pad';
import { PokerPad } from './games/poker-pad';
import { CardPad } from './games/card-pad';
import { PresidentPad } from './games/president-pad';
import { YachtPad } from './games/yacht-pad';
import { LiarPad } from './games/liar-pad';
import { SticksPad } from './games/sticks-pad';
import { LudoPad } from './games/ludo-pad';
import { PenaltyPad } from './games/penalty-pad';
import { DonkeyPad } from './games/donkey-pad';
import { BingoPad } from './games/bingo-pad';
import { HangmanPad } from './games/hangman-pad';
import { DartsPad } from './games/darts-pad';
import { BowlingPad } from './games/bowling-pad';
import { PegsPad } from './games/pegs-pad';
import { BlackjackPad } from './games/blackjack-pad';
import { ChoicePad } from './games/choice-pad';
import { LastCardPad } from './games/last-card-pad';
import { SequencePad } from './games/sequence-pad';
import { WordPad } from './games/word-pad';
import { ImpostorPad } from './games/impostor-pad';
import { ReflexPad } from './games/reflex-pad';
import { StopPad } from './games/stop-pad';
import { GroupsPad } from './games/groups-pad';
import { CodePad } from './games/code-pad';
import { PuzzlePad } from './games/puzzle-pad';
import { GuideSteps } from '@muvuki/client/guide';
import { ShirtsPad } from './games/shirts-pad';
import { TalesPad } from './games/tales-pad';
import { TelephonePad } from './games/telephone-pad';
import { TabooPad } from './games/taboo-pad';
import { BluffPad } from './games/bluff-pad';
import { MemoryPad } from './games/memory-pad';
import { TapsPad } from './games/taps-pad';
import { BombPad } from './games/bomb-pad';
import { BossPad } from './games/boss-pad';
import { EscapePad } from './games/escape-pad';
import { TugPad } from './games/tug-pad';
import { TycoonPad } from './games/tycoon-pad';
import { AuctionPad } from './games/auction-pad';
import { DetectivePad } from './games/detective-pad';
import { TreasurePad } from './games/treasure-pad';
import { DominoPad } from './games/domino-pad';
import { RacePad } from './games/race-pad';
import { SumoPad } from './games/sumo-pad';
import { FleetPad } from './games/fleet-pad';
import { DuelPad } from './games/duel-pad';
import { CavePad } from './games/cave-pad';
import { ChairsPad } from './games/chairs-pad';
import { StatuePad } from './games/statue-pad';
import { CupsPad } from './games/cups-pad';
import { SlapPad } from './games/slap-pad';
import { MinesPad } from './games/mines-pad';
import { DotsPad } from './games/dots-pad';
import { SnakesPad } from './games/snakes-pad';
import { GreedPad } from './games/greed-pad';
import { TrumpsPad } from './games/trumps-pad';
import { LettersPad } from './games/letters-pad';
import { BridgePad } from './games/bridge-pad';
import { UniquePad } from './games/unique-pad';
import { RpsPad } from './games/rps-pad';
import { SpiesPad } from './games/spies-pad';
import { ShipPad } from './games/ship-pad';
import { MazePad } from './games/maze-pad';
import { SilentPad } from './games/silent-pad';
import { PairsPad } from './games/pairs-pad';
import { ConquestPad } from './games/conquest-pad';
import { DefusePad } from './games/defuse-pad';
import { TunePad } from './games/tune-pad';
import { DrawPad } from './games/draw-pad';
import { FriendsPad } from './games/friends-pad';
import { Audience } from './audience';
import { LightNotice } from './light-notice';
import { LeaveGuard } from './leave-guard';
import { Lobby } from './lobby';
import { Progress } from './progress';
import { ReactionBar } from './reaction-bar';
import { TopBar } from './top-bar';
import { Watch } from './watch';

/** Etapas que trocam o que há para ler ou responder. As outras são lances de uma mesma tela. */
const NEW_PAGE: ReadonlySet<string> = new Set([
  'reveal',
  'over',
  'secret',
  'clues',
  'discussion',
  'voting',
  'lastChance',
  'writing',
  'reviewing',
  'answering',
  'pairing',
  'duel',
  'verdict',
  'album',
  'clue',
  'guessing',
  'drawing',
  'picking',
  'hiding',
]);

/** Uma tecla presa não aperta o mesmo botão sem parar, e só o botão principal do mouse joga. */
function ignoreAccidents(): () => void {
  const onKey = (event: KeyboardEvent) => {
    const isPress = event.key === 'Enter' || event.key === ' ';
    if (!event.repeat || !isPress || !(event.target as Element).closest('button')) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button) event.stopPropagation();
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onPointer, true);
  return () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('pointerdown', onPointer, true);
  };
}

@Component({
  selector: 'app-room',
  imports: [
    ChatNotice,
    Confetti,
    LightNotice,
    GameIcon,
    ButtonComponent,
    BlackjackPad,
    DonkeyPad,
    BingoPad,
    HangmanPad,
    DartsPad,
    BowlingPad,
    PegsPad,
    LudoPad,
    PenaltyPad,
    CardPad,
    PresidentPad,
    YachtPad,
    LiarPad,
    SticksPad,
    TrucoPad,
    GolfPad,
    PokerPad,
    BluffPad,
    StopPad,
    GroupsPad,
    CodePad,
    PuzzlePad,
    ShirtsPad,
    TalesPad,
    TelephonePad,
    TabooPad,
    MemoryPad,
    TapsPad,
    BombPad,
    BossPad,
    TugPad,
    TycoonPad,
    AuctionPad,
    DetectivePad,
    TreasurePad,
    DominoPad,
    RacePad,
    SumoPad,
    FleetPad,
    DuelPad,
    CavePad,
    ChairsPad,
    StatuePad,
    CupsPad,
    SlapPad,
    MinesPad,
    DotsPad,
    SnakesPad,
    GreedPad,
    TrumpsPad,
    LettersPad,
    BridgePad,
    UniquePad,
    RpsPad,
    SpiesPad,
    ShipPad,
    MazePad,
    SilentPad,
    PairsPad,
    TurnFrame,
    ConquestPad,
    EscapePad,
    Audience,
    DefusePad,
    TunePad,
    DrawPad,
    FriendsPad,
    ChoicePad,
    Countdown,
    Elapsed,
    GuideSteps,
    GlobalRanking,
    Highlights,
    MatchScores,
    LastCardPad,
    SequencePad,
    WordPad,
    GuessPad,
    ImpostorPad,
    JoinForm,
    Lobby,
    PlayerChip,
    Progress,
    ReactionBar,
    Reactions,
    ReflexPad,
    StartingBar,
    TeamScores,
    TopBar,
    Watch,
  ],
  templateUrl: './room.html',
  styleUrl: './room.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomPage {
  /** Código do QR Code, na URL. */
  readonly code = input<string>();
  readonly isNew = input<boolean>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly error = computed(() => {
    const code = this.socket.error();
    return code && this.i18n.text().errors[code];
  });
  protected readonly formatDuration = formatDuration;
  protected readonly isSpectating = isSpectating;
  /** Reflexo e toques usam a tela inteira como botão. */
  protected readonly hasBar = computed(() => {
    const game = this.socket.room()?.game;
    const isPad = game?.id === 'reflex' || game?.id === 'taps';
    const isOut = !game?.participating || !!this.socket.you()?.sitsOut;
    return !isPad || isOut || game.phase === 'reveal';
  });
  protected readonly standings = computed(() => standings(this.socket.room()));
  protected readonly cheers = computed(() => roundWinners(this.socket.room()));
  /** Se foi quem mais pontuou na partida que acabou. */
  protected readonly hasWon = computed(() => {
    const scores = this.socket.room()?.results?.scores ?? [];
    const best = Math.max(1, ...scores.map(({ points }) => points));
    return scores.some(
      ({ playerId, points }) => playerId === this.socket.you()?.id && points === best,
    );
  });
  protected readonly yourAward = computed(() => {
    const room = this.socket.room();
    return room?.awards?.find((award) => award.playerId === room.you);
  });
  protected readonly firstPlace = computed(() => this.i18n.number(TOURNAMENT.firstPlace));
  /** Pessoas conectadas: quem está só não tem quem esperar. */
  protected readonly humans = computed(
    () =>
      this.socket.room()?.players.filter(({ connected, robot }) => connected && robot === null)
        .length ?? 0,
  );
  protected readonly nextTournamentGame = nextTournamentGame;
  protected readonly seatMs = SEAT_MS;
  /** O dono muda estes também durante o jogo. */
  protected readonly audioOptions = ['music', 'sounds'] as const;
  protected readonly sizes = TOURNAMENT.sizes;
  protected readonly confirm = new ConfirmTap();

  constructor() {
    inject(KeepAwake);
    const fullscreen = inject(Fullscreen);
    /** Ao entrar na sala e a cada partida, o próximo toque põe em tela cheia quem saiu dela. */
    const stage = computed(() => {
      const phase = this.socket.room()?.phase;
      return phase === 'playing' ? phase : phase && 'party';
    });
    effect(() => {
      if (stage()) fullscreen.request();
    });
    const onClick = ({ target }: MouseEvent) => {
      // Antes da sala, só os botões de entrar e de criar a sala: tela cheia no meio da digitação do nome atrapalha.
      if (stage() || (target as Element).closest('[data-enter]')) fullscreen.onTouch();
    };
    document.addEventListener('click', onClick);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('click', onClick));
    inject(DestroyRef).onDestroy(ignoreAccidents());
    inject(DestroyRef).onDestroy(inject(LeaveGuard).watch(this.code));
    this.followScreens();
    const router = inject(Router);
    // O código digitado pode ser outro que o do QR Code: a URL acompanha a sala em que se entrou.
    effect(() => {
      const code = this.socket.room()?.code;
      if (code && code !== untracked(this.code)) void router.navigate([code], { replaceUrl: true });
    });
    effect(() => {
      const code = this.code()?.toUpperCase();
      // Quem pediu uma sala nova não volta para a antiga.
      if (this.isNew()) return;
      untracked(() => {
        if (this.socket.status() === 'idle' && this.socket.session(code)) this.socket.connect();
      });
    });
  }

  /** Cada tela nova começa do topo. No salão, a pessoa volta para onde estava na lista. */
  private followScreens(): void {
    const injector = inject(Injector);
    const screen = computed(() => {
      const room = this.socket.room();
      const game = room?.game;
      if (!room || !game) return room?.phase ?? null;
      const step = NEW_PAGE.has(game.phase) ? game.phase : '';
      return [game.id, 'round' in game ? game.round : '', step].join(' ');
    });
    let shown = untracked(screen);
    let lobbyTop = 0;
    effect(() => {
      const next = screen();
      if (next === shown) return;
      // Aqui a página ainda mostra a tela anterior.
      if (shown === 'lobby') lobbyTop = next ? scrollY : 0;
      shown = next;
      const top = next === 'lobby' ? lobbyTop : 0;
      afterNextRender(() => scrollTo({ top, behavior: 'instant' }), { injector });
    });
  }

  /** `again`: no placar, o voto para repetir o jogo. */
  protected toggleReady(ready: boolean, again?: boolean): void {
    this.socket.sendOnce({ type: 'ready', ready, again });
  }

  protected startNow(): void {
    this.socket.sendOnce({ type: 'host.start' });
  }

  protected backToMatch(): void {
    this.socket.send({ type: 'match.sit', isOut: false });
  }

  protected toLobby(): void {
    this.socket.send({ type: 'host.lobby' });
  }

  protected openAwards(): void {
    this.socket.send({ type: 'host.awards' });
  }

  protected drawLineup(size: number): void {
    this.socket.send({ type: 'host.lineup', size });
  }

  protected setEffects(choice: EffectChoice): void {
    this.socket.send({ type: 'host.effects', choice });
  }

  protected toggle(key: OptionKey): void {
    const value = !this.socket.room()!.settings.options[key];
    this.socket.send({ type: 'host.option', key, value });
  }

  /** Pede um segundo toque: encerra a partida de todos. */
  protected endGame(): void {
    if (this.confirm.tap('end')) this.socket.send({ type: 'host.lobby' });
  }
}
