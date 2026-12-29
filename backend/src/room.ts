import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  type EffectChoice,
  type LightReason,
  CHAT_GAP_MS,
  CHOICES,
  GAMES,
  HIGHLIGHT_KINDS,
  LIMITS,
  RANKING,
  REACTION_GAP_MS,
  SEAT_MS,
  TAGS_OF,
  TOURNAMENT,
  type Avatar,
  type ChatMessage,
  type Face,
  HOUSE,
  type HouseQuestion,
  type Reaction,
  type ClientMessage,
  type CloseReason,
  type ErrorCode,
  type GameId,
  type GameInfo,
  type Language,
  type MatchRecord,
  type RobotLevel,
  type RoomAccess,
  type RoomListing,
  type RoomSettings,
  type RuleKey,
  type ScoreRecord,
  type RoomView,
  type ScoreEntry,
  type SeenQuestions,
  type ServerMessage,
  type Team,
  type Vote,
} from '@muvuki/shared';
import { loadSeen, saveSeen } from './games/banks.ts';
import { isRude, maskText } from './moderation.ts';
import type { Profile } from './profiles.ts';
import { gainsOf, type MatchGain } from './ranking.ts';
import { giveAwards } from './awards.ts';
import { plain, ActionError, shuffle, type Game, type RobotMove } from './games/game.ts';
import { Tally, type SavedTally } from './games/tally.ts';
import { GAME_FACTORIES } from './games/index.ts';

export const TIMES = {
  seat: SEAT_MS,
  /** O dono que cai passa o cargo depois disso. */
  host: 15_000,
  /** Sala sem ninguém conectado no aparelho. */
  empty: 600_000,
  results: 60_000,
  /** De quanto em quanto a sala confere se a troca de versão já passou. */
  updating: 10_000,
  /** Tempo de leitura do guia; todos prontos adianta. */
  guide: 90_000,
  /** Placar entre dois jogos do torneio. */
  between: 30_000,
  /** Prêmios da festa. */
  awards: 120_000,
  /** Tempo da plateia para apostar depois que a partida começa. */
  bets: 20_000,
  /** Contagem quando quase todos estão prontos. */
  ready: 5_000,
} as const;

/** Acima disso, a sala segue sem esperar os últimos. */
const READY_SHARE = 0.75;

/** Chance de acerto dos robôs, do fácil ao difícil. */
const ROBOT_SKILL = [0.45, 0.7, 0.92] as const;
const ROBOT_NAMES = [
  'Bip',
  'Chip',
  'Pixel',
  'Turbo',
  'Zap',
  'Tilt',
  'Byte',
  'Zuca',
  'Robô',
  'Bug',
  'Mega',
  'Laser',
];

/** Partidas e placares guardados por sala. */
const HISTORY = 12;
const BOARDS = 8;

/** De onde alguém chegou: serve para reconhecer quem volta e barrar quem foi expulso. */
export interface Origin {
  readonly profile: Profile | null;
  readonly ip: string;
}
const NOWHERE: Origin = { profile: null, ip: '' };

/** Leve de propósito: o servidor é um Raspberry Pi, e o `Hub` limita as tentativas. */
const hashPassword = (password: string, salt: Buffer) =>
  scryptSync(password.normalize('NFC'), salt, 32, { N: 4_096 });

/** Telas de confiança guardadas por sala. */
const KNOWN_SCREENS = 20;

/** Alguém da plateia. */
interface Watcher {
  readonly id: string;
  readonly origin: Origin;
  readonly token: string;
  name: string;
  avatar: Avatar;
  peer: Peer | null;
  offlineSince: number;
  reactedAt: number;
  chattedAt: number;
  score: number;
  /** Em quem apostou nesta partida. */
  pick: string | null;
}

/** Uma conexão, vista pela sala. */
export interface Peer {
  send(message: ServerMessage): void;
  close(reason: CloseReason): void;
}

interface Player {
  readonly id: string;
  /** Nos placares da sala. Vem do aparelho: quem troca de nome continua com os pontos. */
  readonly key: string;
  readonly origin: Origin;
  readonly token: string;
  name: string;
  avatar: Face;
  color: number;
  peer: Peer | null;
  offlineSince: number;
  ready: boolean;
  /** No placar, quer o mesmo jogo de novo. Só conta com `ready`. */
  again: boolean;
  /** Saiu desta partida e continua na sala. */
  sitsOut: boolean;
  vote: Vote | null;
  /** Sempre definido, para os times poderem ser ligados a qualquer momento. */
  team: Team;
  reactedAt: number;
  chattedAt: number;
  /** Nulo em pessoas. Um robô nunca tem conexão. */
  readonly robot: RobotLevel | null;
}

interface Tournament {
  readonly games: GameId[];
  index: number;
  /** Por `Player.key`, como nos placares da sala. */
  readonly scores: Map<string, number>;
  /** Pontos de cada jogo encerrado, também por `Player.key`. */
  readonly rounds: Map<string, number>[];
  readonly tally: Tally;
}

/** Placar de uma formação da sala, por `Player.key`: quem sai e volta reencontra os pontos. */
type Board = Map<string, ScoreRecord>;

type SavedPlayer = Omit<
  Player,
  | 'key'
  | 'peer'
  | 'offlineSince'
  | 'ready'
  | 'again'
  | 'sitsOut'
  | 'team'
  | 'reactedAt'
  | 'chattedAt'
  | 'robot'
  | 'origin'
> & {
  /** Faltam nas salas guardadas antes de cada um deles. */
  readonly key?: string;
  readonly team?: Team;
  readonly robot?: RobotLevel | null;
  readonly profile?: Profile | null;
};

/** A sala entre duas versões do servidor. A partida em andamento não entra: o servidor espera ela acabar. */
export interface RoomSnapshot {
  readonly code: string;
  readonly language: Language;
  readonly players: readonly SavedPlayer[];
  /** Ausente nas salas guardadas antes de dar para sair no meio da partida. */
  readonly gone?: readonly SavedPlayer[];
  /** Ausentes nas salas guardadas antes da lista de salas. */
  readonly access?: RoomAccess;
  readonly password?: { readonly salt: string; readonly hash: string } | null;
  readonly knownScreens?: readonly string[];
  readonly banned?: readonly number[];
  readonly hostId: string | null;
  readonly nextId: number;
  readonly phase: RoomView['phase'];
  readonly gameId: GameId | null;
  readonly results: RoomView['results'];
  readonly tournament: {
    readonly games: readonly GameId[];
    readonly index: number;
    readonly scores: readonly (readonly [string, number])[];
    readonly rounds: readonly (readonly (readonly [string, number])[])[];
    readonly tally: SavedTally;
  } | null;
  readonly settings: RoomSettings;
  readonly startedAt: number;
  readonly history: readonly MatchRecord[];
  readonly boards: readonly (readonly [string, readonly (readonly [string, ScoreRecord])[]])[];
  readonly gameBoardKey: string;
  /** Ausentes nas salas guardadas antes da plateia e dos prêmios. */
  readonly audience?: readonly (Omit<
    Watcher,
    'peer' | 'offlineSince' | 'pick' | 'reactedAt' | 'chattedAt' | 'origin'
  > & { readonly profile?: Profile | null })[];
  /** Ausente nas salas guardadas antes do chat. */
  readonly chat?: readonly ChatMessage[];
  readonly partyTally?: SavedTally;
  readonly house?: readonly HouseQuestion[];
  /** Ausente nas salas guardadas pela v0.15. */
  readonly seen?: SeenQuestions;
}

/** A versão nova pode ter tirado um jogo. */
const exists = (id: Vote | null) => CHOICES.some((choice) => choice.id === id);

const nameKey = (name: string) => name.toLocaleLowerCase('pt-BR');
/** Nenhum nome começa com um tab, então as duas chaves não se confundem. */
const profileKey = ({ id }: Profile) => `\t${id}`;

const savePlayer = (player: Player): SavedPlayer => {
  const { id, key, token, name, avatar, color, vote, team, robot, origin } = player;
  return { id, key, profile: origin.profile, token, name, avatar, color, vote, team, robot };
};

const loadPlayer = ({ profile, ...player }: SavedPlayer, index: number, now: number): Player => ({
  ...player,
  key: player.key ?? nameKey(player.name),
  origin: { profile: profile ?? null, ip: '' },
  team: player.team ?? (index % 2 ? 1 : 0),
  robot: player.robot ?? null,
  // Os robôs de salas guardadas antes usavam o avatar dos jogadores.
  avatar: typeof player.robot === 'number' ? 'bot' : player.avatar,
  reactedAt: 0,
  chattedAt: 0,
  again: false,
  sitsOut: false,
  vote: exists(player.vote) ? player.vote : null,
  peer: null,
  offlineSince: now,
  ready: false,
});

const defaultSettings = (): RoomSettings => ({
  options: {
    teams: false,
    guide: true,
    music: true,
    sounds: true,
    background: true,
    speedBonus: true,
    resetScores: true,
    chat: true,
  },
  effects: 'auto',
  rules: {},
});

/** Pontos do torneio pela posição no jogo: empatados ganham o mesmo, e quem não pontuou fica com zero. */
function placePoints(scores: readonly ScoreEntry[], firstPlace: number): ScoreEntry[] {
  return scores.map(({ playerId, points }) => {
    const ahead = scores.filter((other) => other.points > points).length;
    const share = points > 0 ? (scores.length - ahead) / scores.length : 0;
    return { playerId, points: Math.round(firstPlace * share) };
  });
}

const newToken = () => randomBytes(32).toString('base64url');

export class Room {
  readonly code: string;
  access: RoomAccess = 'code';
  private password: { readonly salt: Buffer; readonly hash: Buffer } | null = null;
  /** Telas que já mostraram a sala: voltam sem a senha. */
  private readonly knownScreens = new Set<string>();
  /** Expulsos, por perfil e por endereço: quem apaga o perfil não volta com outro. */
  private readonly banned = new Set<number | string>();
  private language: Language;
  private readonly onEmpty: () => void;
  /** Pontos do ranking de cada partida que valeu. */
  private readonly onMatch: (gains: readonly MatchGain[]) => void;
  private readonly random: () => number;
  private players: Player[] = [];
  /** Quem saiu fora do salão. A vaga e os pontos esperam por quem voltar no mesmo aparelho. */
  private gone: Player[] = [];
  private audience: Watcher[] = [];
  /** Sempre a mesma lista: o sorteio lembra por ela o que já saiu. */
  private readonly house: HouseQuestion[] = [];
  private audienceResult: RoomView['audienceResult'] = null;
  private betsUntil = 0;
  /** O que cada um fez na festa inteira, para os prêmios. */
  private partyTally = new Tally();
  private awards: RoomView['awards'] = null;
  private awardsUntil = 0;
  private readonly screens = new Map<string, Peer>();
  /** Painéis que desligaram as animações sozinhos. */
  private readonly lightScreens = new Map<Peer, LightReason>();
  /** Aparelhos que só assistem à partida. Recebem o que o painel recebe, mas a sala não os conta como painel. */
  private readonly viewers = new Set<Peer>();
  private chat: ChatMessage[] = [];
  private hostId: string | null = null;
  private nextId = 1;
  private phase: RoomView['phase'] = 'lobby';
  private game: Game | null = null;
  private gameId: GameId | null = null;
  private results: RoomView['results'] = null;
  private resultsUntil = 0;
  private guideUntil = 0;
  private readyUntil = 0;
  private tournament: Tournament | null = null;
  private settings = defaultSettings();
  private startedAt = 0;
  private gameStartedAt = 0;
  private readonly history: MatchRecord[] = [];
  private readonly boards = new Map<string, Board>();
  /** Formação que começou a partida: quem entra no meio não muda o placar dela. */
  private gameBoardKey = '';
  /** O que a sala já viu de cada banco de perguntas. */
  private seen = new Map<readonly unknown[], Set<unknown>>();
  /** Há sorteio que ainda não foi guardado para as próximas festas. */
  private hasNewSeen = false;
  /** Jogada que cada robô vai fazer, e quando. */
  private readonly robotMoves = new Map<string, RobotMove & { readonly at: number }>();
  private emptySince = Date.now();
  private timer: NodeJS.Timeout | undefined;
  private closed = false;
  /** Tempo até a troca de versão, enquanto há uma à espera. */
  private updateMs: (() => number | null) | null = null;

  constructor(
    code: string,
    language: Language,
    onEmpty: () => void,
    onMatch: (gains: readonly MatchGain[]) => void = () => {},
    random: () => number = Math.random,
  ) {
    this.code = code;
    this.language = language;
    this.onEmpty = onEmpty;
    this.onMatch = onMatch;
    this.random = random;
    this.schedule();
  }

  // ---------- Entrada e saída ----------

  addScreen(peer: Peer, token?: string, effects?: EffectChoice): ErrorCode | null {
    const known = token !== undefined && this.screens.get(token);
    if (known && known !== peer) known.close('replaced');
    else if (!known && this.screens.size >= LIMITS.screensPerRoom) return 'screens_full';
    const key = known ? token : newToken();
    this.screens.set(key, peer);
    if (known) this.lightScreens.delete(known);
    if (effects) this.settings = { ...this.settings, effects };
    this.knownScreens.add(key);
    if (this.knownScreens.size > KNOWN_SCREENS)
      this.knownScreens.delete(this.knownScreens.values().next().value!);
    this.greet(peer, key);
    this.update();
    return null;
  }

  /** Quem está fora da partida e quer assistir pelo próprio aparelho. */
  addViewer(peer: Peer): ErrorCode | null {
    if (this.viewers.size >= LIMITS.watchersPerRoom) return 'screens_full';
    this.viewers.add(peer);
    peer.send({ type: 'welcome', code: this.code, token: '' });
    peer.send({ type: 'state', room: this.view(null) });
    return null;
  }

  private greet(peer: Peer, token: string): void {
    peer.send({ type: 'welcome', code: this.code, token });
    if (this.chat.length) peer.send({ type: 'chats', messages: this.chat });
  }

  addPlayer(peer: Peer, name: string, avatar: Avatar, origin = NOWHERE): ErrorCode | null {
    const { profile, ip } = origin;
    if (this.access !== 'code' && (this.banned.has(ip) || (profile && this.banned.has(profile.id))))
      return 'banned';
    if (this.access === 'public' && isRude(name)) return 'rude_name';
    const people = [...this.players, ...this.audience];
    const isSame = (person: Player | Watcher) => nameKey(person.name) === nameKey(name);
    // O mesmo aparelho, sem a sessão da sala: volta para o próprio lugar, até com outro nome.
    const seats = people.filter((person) => profile && person.origin.profile?.id === profile.id);
    const own = seats.find(isSame) ?? seats.find((person) => !person.peer);
    if (people.some((person) => person !== own && isSame(person))) return 'name_taken';
    if (own) {
      own.name = name;
      own.avatar = avatar;
      return this.resumePlayer(peer, own.token);
    }
    if (this.players.length >= LIMITS.playersPerRoom) {
      // Gente tem preferência: o último robô dá o lugar.
      const robot = this.players.findLast((player) => player.robot !== null);
      if (!robot) return this.addWatcher(peer, name, avatar, origin);
      this.remove(robot, 'left');
    }
    const former = this.gone.find((item) => profile && item.origin.profile?.id === profile.id);
    if (former) {
      former.name = name;
      former.avatar = avatar;
    }
    const player = former ? this.reseat(former, peer) : this.seat(peer, name, avatar, null, origin);
    this.hostId ??= player.id;
    this.greet(peer, player.token);
    this.update();
    return null;
  }

  /** Com a sala cheia, quem chega assiste, reage e aposta. */
  private addWatcher(peer: Peer, name: string, avatar: Avatar, origin: Origin): ErrorCode | null {
    if (this.audience.length >= LIMITS.audiencePerRoom) return 'room_full';
    const watcher: Watcher = {
      id: `a${this.nextId++}`,
      origin,
      token: newToken(),
      name,
      avatar,
      peer,
      offlineSince: 0,
      reactedAt: 0,
      chattedAt: 0,
      score: 0,
      pick: null,
    };
    this.audience.push(watcher);
    this.greet(peer, watcher.token);
    this.update();
    return null;
  }

  private seat(
    peer: Peer | null,
    name: string,
    avatar: Face,
    robot: RobotLevel | null,
    origin = NOWHERE,
    token = newToken(),
  ): Player {
    const own = origin.profile && profileKey(origin.profile);
    // Dois jogadores no mesmo aparelho: o segundo é reconhecido pelo nome.
    const isTaken = this.players.some((player) => player.key === own);
    const key = own && !isTaken ? own : nameKey(name);
    this.gone = this.gone.filter((player) => player.key !== key);
    const player: Player = {
      id: `p${this.nextId++}`,
      key,
      origin,
      token,
      name,
      avatar,
      color: this.freeColor(),
      peer,
      offlineSince: 0,
      ready: false,
      again: false,
      sitsOut: false,
      vote: null,
      team: this.smallerTeam,
      reactedAt: 0,
      chattedAt: 0,
      robot,
    };
    this.players.push(player);
    return player;
  }

  /** Devolve a vaga de quem saiu: a mesma mão, os mesmos pontos. */
  private reseat(player: Player, peer: Peer): Player {
    this.gone = this.gone.filter((item) => item !== player);
    if (this.players.some(({ color }) => color === player.color)) player.color = this.freeColor();
    player.peer = peer;
    this.players.push(player);
    return player;
  }

  /** De preferência, uma cor que os placares não mostrem em quem saiu. */
  private freeColor(): number {
    const colors = Array.from({ length: LIMITS.playersPerRoom }, (_, index) => index + 1);
    const free = colors.filter((color) => !this.players.some((player) => player.color === color));
    return free.find((color) => !this.gone.some((player) => player.color === color)) ?? free[0]!;
  }

  private addRobot(level: RobotLevel): void {
    if (this.players.length >= LIMITS.playersPerRoom) return;
    const used = new Set(this.players.map((player) => nameKey(player.name)));
    const name = ROBOT_NAMES.find((item) => !used.has(nameKey(item)));
    if (name) this.seat(null, name, 'bot', level);
  }

  resumePlayer(peer: Peer, token: string): ErrorCode | null {
    const player =
      this.players.find((item) => item.token === token && item.robot === null) ??
      this.audience.find((item) => item.token === token);
    if (!player) return this.resumeGone(peer, token);
    const previous = player.peer;
    player.peer = peer;
    if (previous && previous !== peer) previous.close('replaced');
    this.greet(peer, token);
    this.update();
    return null;
  }

  /** Perdeu a vaga no meio da festa e a página ainda guarda a sessão. */
  private resumeGone(peer: Peer, token: string): ErrorCode | null {
    const former = this.gone.find((item) => item.token === token);
    const isFree = [...this.players, ...this.audience].every(
      ({ name }) => nameKey(name) !== nameKey(former?.name ?? ''),
    );
    if (!former || !isFree || this.players.length >= LIMITS.playersPerRoom)
      return 'session_expired';
    this.reseat(former, peer);
    this.hostId ??= former.id;
    this.greet(peer, token);
    this.update();
    return null;
  }

  /** O perfil de quem está nesta conexão. Nulo para as telas e para quem joga sem um. */
  profileOf(peer: Peer): Profile | null {
    return (
      [...this.players, ...this.audience].find((person) => person.peer === peer)?.origin.profile ??
      null
    );
  }

  /** A conexão caiu: o painel sai na hora e o jogador fica com a vaga guardada. */
  disconnect(peer: Peer): void {
    if (this.closed || this.viewers.delete(peer)) return;
    for (const [token, screen] of this.screens) if (screen === peer) this.screens.delete(token);
    this.lightScreens.delete(peer);
    const watcher = this.audience.find((item) => item.peer === peer);
    if (watcher) {
      watcher.peer = null;
      watcher.offlineSince = Date.now();
    }
    const player = this.playerOf(peer);
    if (player) {
      player.peer = null;
      player.offlineSince = Date.now();
      player.ready = false;
      this.settleGame();
    }
    this.update();
  }

  // ---------- Quem encontra a sala ----------

  setAccess(access: RoomAccess, password?: string): void {
    this.access = access;
    const salt = randomBytes(16);
    this.password =
      access === 'password' && password ? { salt, hash: hashPassword(password, salt) } : null;
  }

  checkPassword(password: string): boolean {
    const { password: saved } = this;
    return !!saved && timingSafeEqual(hashPassword(password, saved.salt), saved.hash);
  }

  /** Quem já está na sala, ou a tela que já a mostrou, não digita a senha de novo. */
  trusts(token: string): boolean {
    return (
      this.knownScreens.has(token) ||
      [...this.players, ...this.audience].some((person) => person.token === token)
    );
  }

  /** O que a lista mostra. Nulo fora dela ou sem ninguém conectado. */
  get listing(): RoomListing | null {
    const host = this.players.find((player) => player.id === this.hostId);
    if (this.access === 'code' || this.closed || !host?.peer || host.avatar === 'bot') return null;
    return {
      code: this.code,
      access: this.access,
      language: this.language,
      host: { name: host.name, tag: host.origin.profile?.tag ?? null, avatar: host.avatar },
      // Um robô dá o lugar a quem chega.
      players: this.players.filter((player) => player.robot === null).length,
      max: LIMITS.playersPerRoom,
      game: this.phase === 'playing' ? this.gameId : null,
    };
  }

  /** Entre amigos, quem saiu por engano pode voltar. Nas salas da lista, não. */
  private ban({ origin }: Player | Watcher): void {
    if (this.access === 'code') return;
    if (origin.profile) this.banned.add(origin.profile.id);
    if (origin.ip) this.banned.add(origin.ip);
  }

  close(reason: CloseReason): void {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    for (const peer of this.peers()) peer.close(reason);
    this.onEmpty();
  }

  /** Começa sabendo o que a tela já viu em outras festas. */
  loadHouse(questions: readonly HouseQuestion[]): void {
    this.house.splice(0, this.house.length, ...questions);
  }

  remember(seen: SeenQuestions): void {
    this.seen = loadSeen(seen);
  }

  // ---------- Troca de versão ----------

  get isPlaying(): boolean {
    return this.phase === 'playing';
  }

  private get updating(): boolean {
    return this.updateMs !== null;
  }

  /** Com alguém para ler o aviso de versão nova. */
  get isOccupied(): boolean {
    return !this.peers().next().done;
  }

  /** Avisa que há versão nova e segura o começo de outra partida. Nulo volta ao normal. */
  setUpdating(updateMs: (() => number | null) | null): void {
    this.updateMs = updateMs;
    if (!updateMs && this.phase !== 'playing') this.startWhenReady();
    this.update();
  }

  /** Para sem avisar ninguém: as páginas ficam tentando voltar e encontram a sala no servidor novo. */
  suspend(): RoomSnapshot {
    this.closed = true;
    clearTimeout(this.timer);
    const { tournament } = this;
    return {
      code: this.code,
      language: this.language,
      players: this.players.map(savePlayer),
      gone: this.gone.map(savePlayer),
      hostId: this.hostId,
      nextId: this.nextId,
      phase: this.phase,
      gameId: this.gameId,
      results: this.results,
      tournament: tournament && {
        games: tournament.games,
        index: tournament.index,
        scores: [...tournament.scores],
        rounds: tournament.rounds.map((round) => [...round]),
        tally: tournament.tally.save(),
      },
      settings: this.settings,
      startedAt: this.startedAt,
      history: this.history,
      boards: [...this.boards].map(([key, board]) => [key, [...board]]),
      gameBoardKey: this.gameBoardKey,
      seen: saveSeen(this.seen),
      audience: this.audience.map(({ id, token, name, avatar, score, origin }) => ({
        id,
        profile: origin.profile,
        token,
        name,
        avatar,
        score,
      })),
      partyTally: this.partyTally.save(),
      house: this.house,
      chat: this.chat,
      access: this.access,
      password: this.password && {
        salt: this.password.salt.toString('base64'),
        hash: this.password.hash.toString('base64'),
      },
      knownScreens: [...this.knownScreens],
      // Sem os endereços: eles não vão para o arquivo.
      banned: [...this.banned].filter((item) => typeof item === 'number'),
    };
  }

  /** Recoloca uma sala guardada. Todos entram como desconectados e têm o tempo normal para voltar. */
  restore(saved: RoomSnapshot): void {
    const now = Date.now();
    const defaults = defaultSettings();
    this.access = saved.access ?? 'code';
    this.password = saved.password
      ? {
          salt: Buffer.from(saved.password.salt, 'base64'),
          hash: Buffer.from(saved.password.hash, 'base64'),
        }
      : null;
    for (const key of saved.knownScreens ?? []) this.knownScreens.add(key);
    for (const id of saved.banned ?? []) this.banned.add(id);
    this.players = saved.players.map((player, index) => loadPlayer(player, index, now));
    this.gone = (saved.gone ?? []).map((player, index) => loadPlayer(player, index, now));
    this.audience = (saved.audience ?? []).map(({ profile, ...watcher }) => ({
      ...watcher,
      origin: { profile: profile ?? null, ip: '' },
      peer: null,
      offlineSince: now,
      reactedAt: 0,
      chattedAt: 0,
      pick: null,
    }));
    this.partyTally = Tally.from(saved.partyTally ?? []);
    this.loadHouse(saved.house ?? []);
    this.chat = [...(saved.chat ?? [])];
    this.hostId = saved.hostId;
    this.nextId = saved.nextId;
    this.settings = {
      options: { ...defaults.options, ...saved.settings.options },
      // Falta nas salas guardadas por versões anteriores.
      effects: saved.settings.effects ?? defaults.effects,
      rules: saved.settings.rules,
    };
    this.startedAt = saved.startedAt;
    this.gameBoardKey = saved.gameBoardKey;
    this.remember(saved.seen ?? {});
    this.history.push(...saved.history.filter((match) => exists(match.gameId)));
    for (const [key, board] of saved.boards) this.boards.set(key, new Map(board));
    const { tournament } = saved;
    if (tournament?.games.every(exists))
      this.tournament = {
        games: [...tournament.games],
        index: tournament.index,
        scores: new Map(tournament.scores),
        rounds: tournament.rounds.map((round) => new Map(round)),
        tally: Tally.from(tournament.tally),
      };
    const isLost = saved.phase === 'playing' && !this.tournament;
    if (
      !isLost &&
      (tournament === null || this.tournament) &&
      (!saved.gameId || exists(saved.gameId))
    ) {
      // Partida interrompida no torneio recomeça pelo guia dela.
      this.phase =
        saved.phase === 'playing' ? 'guide' : saved.phase === 'awards' ? 'lobby' : saved.phase;
      this.gameId = saved.gameId;
      this.results = saved.results && {
        ...saved.results,
        // Falta nas salas guardadas por versões anteriores.
        points: saved.results.points ?? [],
        endedEarly: saved.results.endedEarly ?? false,
        highlights: saved.results.highlights.map(({ playerId, items }) => ({
          playerId,
          items: items.filter((item) => HIGHLIGHT_KINDS.includes(item.kind)),
        })),
      };
    } else this.tournament = null;
    this.guideUntil = now + TIMES.guide;
    this.resultsUntil = now + TIMES.results;
    this.emptySince = now;
    this.update();
  }

  // ---------- Mensagens ----------

  handle(peer: Peer, message: ClientMessage): ErrorCode | null {
    const watcher = this.audience.find((item) => item.peer === peer);
    if (watcher) return this.handleWatcher(watcher, message);
    if (message.type === 'screen.light') return this.reportLight(peer, message.reason);
    const player = this.playerOf(peer);
    if (!player) return 'invalid_message';
    const isHost = player.id === this.hostId;
    switch (message.type) {
      case 'player.leave':
        this.remove(player, 'left');
        break;
      case 'match.sit':
        if (!this.game || !this.isInMatch(player.id) || player.sitsOut === message.isOut) break;
        player.sitsOut = message.isOut;
        player.ready = false;
        this.settleGame();
        break;
      case 'vote':
        if (this.phase !== 'lobby') break;
        player.vote = message.choice;
        break;
      case 'react':
        // Nada mudou na sala: não precisa mandar o estado a todos.
        this.react(player, message.reaction);
        return null;
      case 'chat':
        this.say(player, message.text);
        return null;
      case 'team':
        if (this.phase === 'lobby') player.team = message.team;
        break;
      case 'ready':
        if (this.phase === 'playing' && !this.isRevealing) break;
        player.ready = message.ready;
        player.again = message.again ?? player.again;
        this.startWhenReady();
        break;
      case 'host.start':
        if (!isHost) break;
        this.advance();
        break;
      case 'host.lineup':
        if (isHost && this.phase === 'lineup') this.openLineup(message.size);
        break;
      case 'host.lobby':
        if (isHost && this.phase !== 'lobby') this.backToLobby();
        break;
      case 'host.addQuestion': {
        if (!isHost || this.house.length >= HOUSE.max) break;
        const { right, wrong } = message.question;
        if (new Set([right, ...wrong].map((answer) => plain(answer) || answer)).size < 4)
          return 'answers_repeat';
        this.house.push(message.question);
        this.shareHouse();
        break;
      }
      case 'host.removeQuestion':
        if (!isHost || !this.house[message.index]) break;
        this.house.splice(message.index, 1);
        this.shareHouse();
        break;
      case 'host.awards':
        if (isHost && !this.nextGame && (this.phase === 'lobby' || this.phase === 'results'))
          this.openAwards();
        break;
      case 'host.robot':
        if (isHost && this.phase === 'lobby') this.addRobot(message.level);
        break;
      case 'host.access':
        if (!isHost) break;
        if (message.access === 'public' && isRude(player.name)) return 'rude_name';
        this.setAccess(message.access, message.password);
        break;
      case 'host.language':
        // As perguntas da partida já foram sorteadas no idioma anterior.
        if (isHost && this.phase !== 'playing') this.language = message.language;
        break;
      case 'host.replay':
        if (isHost && this.phase === 'results' && !this.tournament && !this.updating) this.start();
        break;
      case 'host.option':
        // O som pode incomodar no meio de um jogo: só ele muda fora do salão.
        if (
          isHost &&
          (this.phase === 'lobby' || message.key === 'music' || message.key === 'sounds')
        )
          this.settings = {
            ...this.settings,
            options: { ...this.settings.options, [message.key]: message.value },
          };
        if (message.key === 'teams' && message.value && this.phase === 'lobby') this.balanceTeams();
        break;
      case 'host.effects':
        // O dono só descobre que o painel travou no meio do jogo: muda em qualquer fase.
        if (isHost) this.settings = { ...this.settings, effects: message.choice };
        break;
      case 'host.rule':
        if (isHost && this.phase === 'lobby')
          this.changeRule(message.gameId, message.key, message.value);
        break;
      case 'host.defaults':
        if (isHost && this.phase === 'lobby') this.settings = defaultSettings();
        break;
      case 'host.clearScores':
        if (isHost && this.phase === 'lobby') this.boards.delete(this.boardKey);
        break;
      case 'host.kick': {
        const target = this.players.find((item) => item.id === message.playerId);
        if (isHost && target && target !== player) {
          this.ban(target);
          this.remove(target, 'kicked');
        }
        const guest = this.audience.find((item) => item.id === message.playerId);
        if (isHost && guest) {
          this.ban(guest);
          this.dismiss(guest, 'kicked');
        }
        break;
      }
      case 'game.action':
        if (!this.game || !this.isInMatch(player.id) || player.sitsOut) break;
        try {
          if (this.game.act(player.id, message.action, Date.now()) === 'silent') return null;
        } catch (error) {
          if (error instanceof ActionError) return error.code;
          throw error;
        }
        break;
      default:
        return 'invalid_message';
    }
    this.update();
    return null;
  }

  private reportLight(peer: Peer, reason: LightReason | null): ErrorCode | null {
    if (![...this.screens.values()].includes(peer)) return 'invalid_message';
    if ((this.lightScreens.get(peer) ?? null) === reason) return null;
    if (reason) this.lightScreens.set(peer, reason);
    else this.lightScreens.delete(peer);
    this.update();
    return null;
  }

  private handleWatcher(watcher: Watcher, message: ClientMessage): ErrorCode | null {
    switch (message.type) {
      case 'player.leave':
        this.dismiss(watcher, 'left');
        break;
      case 'react':
        this.react(watcher, message.reaction);
        return null;
      case 'chat':
        this.say(watcher, message.text);
        return null;
      case 'audience.pick':
        if (this.betsMs !== null && this.online.some((player) => player.id === message.playerId))
          watcher.pick = message.playerId;
        break;
      case 'audience.seat':
        this.promote(watcher);
        break;
      case 'ready':
        // O aparelho desbloqueado manda isto para saber se a conexão ainda vale.
        break;
      default:
        return 'invalid_message';
    }
    this.update();
    return null;
  }

  private get hasScreen(): boolean {
    return this.screens.size > 0;
  }

  /** Quem mostra a sala: as telas ou, sem nenhuma, os aparelhos. */
  private toViewers(message: ServerMessage, exceptId?: string): void {
    if (this.hasScreen) for (const screen of this.screens.values()) screen.send(message);
    else
      for (const { id, peer } of [...this.players, ...this.audience])
        if (id !== exceptId) peer?.send(message);
    for (const viewer of this.viewers) viewer.send(message);
  }

  /** Quem guarda a memória da sala para as próximas festas: as telas ou, sem nenhuma, o dono. */
  private toKeepers(message: ServerMessage): void {
    if (this.hasScreen) for (const screen of this.screens.values()) screen.send(message);
    else this.players.find((player) => player.id === this.hostId)?.peer?.send(message);
  }

  private shareHouse(): void {
    this.toKeepers({ type: 'house', questions: this.house });
  }

  private react(person: Player | Watcher, reaction: Reaction): void {
    const now = Date.now();
    if (now - person.reactedAt < REACTION_GAP_MS) return;
    person.reactedAt = now;
    const message = { type: 'reaction', playerId: person.id, reaction } as const;
    this.toViewers(message);
    // Com um painel, `toViewers` não chega aos aparelhos.
    if (this.hasScreen)
      for (const { peer } of [...this.players, ...this.audience]) peer?.send(message);
  }

  private say(person: Player | Watcher, text: string): void {
    const now = Date.now();
    if (!this.settings.options.chat || now - person.chattedAt < CHAT_GAP_MS) return;
    person.chattedAt = now;
    const { id: playerId, name } = person;
    const message = {
      id: (this.chat.at(-1)?.id ?? 0) + 1,
      playerId,
      name,
      text: this.access === 'public' ? maskText(text) : text,
    };
    this.chat = [...this.chat, message].slice(-LIMITS.chatHistory);
    for (const peer of [...this.screens.values(), ...this.people])
      peer.send({ type: 'chat', message });
  }

  private dismiss(watcher: Watcher, reason: CloseReason): void {
    this.audience = this.audience.filter((item) => item !== watcher);
    watcher.peer?.close(reason);
  }

  /** Da plateia para uma vaga livre. A sessão do aparelho continua a mesma. */
  private promote(watcher: Watcher): void {
    if (this.phase !== 'lobby' || this.players.length >= LIMITS.playersPerRoom) return;
    this.audience = this.audience.filter((item) => item !== watcher);
    const player = this.seat(
      watcher.peer,
      watcher.name,
      watcher.avatar,
      null,
      watcher.origin,
      watcher.token,
    );
    this.hostId ??= player.id;
  }

  /** Do guia até pouco depois do começo da partida. */
  private get betsMs(): number | null {
    if (!this.audience.length) return null;
    if (this.phase === 'guide') return Math.max(0, this.guideUntil - Date.now());
    if (this.phase !== 'playing') return null;
    return this.betsUntil > Date.now() ? this.betsUntil - Date.now() : null;
  }

  /** Acerta quem apostou em alguém que ficou em primeiro. */
  private settleBets(scores: readonly ScoreEntry[]): void {
    const best = Math.max(...scores.map((entry) => entry.points));
    const bets = this.audience.filter((watcher) => watcher.pick !== null);
    let right = 0;
    for (const watcher of bets) {
      const points = scores.find((entry) => entry.playerId === watcher.pick)?.points ?? 0;
      if (points > 0 && points === best) {
        watcher.score++;
        right++;
      }
    }
    this.audienceResult = bets.length ? { right, total: bets.length } : null;
  }

  /** O próximo do torneio, se houver. */
  private get nextGame(): GameId | undefined {
    return this.tournament?.games[this.tournament.index + 1];
  }

  private openAwards(): void {
    if (!this.history.length) return;
    this.awards = giveAwards(
      this.online.map((player) => player.id),
      this.partyTally,
      (id) => this.keyOf(id)!,
    );
    this.phase = 'awards';
    this.tournament = null;
    this.awardsUntil = Date.now() + TIMES.awards;
    for (const player of this.players) player.ready = false;
  }

  // ---------- Regras da sala ----------

  private get smallerTeam(): Team {
    const second = this.players.filter((player) => player.team === 1).length;
    return second < this.players.length - second ? 1 : 0;
  }

  /** Quem saiu pode ter deixado um time vazio. */
  private balanceTeams(): void {
    this.players.forEach((player, index) => (player.team = index % 2 ? 1 : 0));
  }

  private get humans(): Player[] {
    return this.players.filter((player) => player.peer !== null);
  }

  /** Quem pode jogar agora: as pessoas conectadas e os robôs. */
  private get online(): Player[] {
    return this.players.filter((player) => player.peer !== null || player.robot !== null);
  }

  private playersFor({ humansOnly }: { readonly humansOnly?: true }): Player[] {
    return humansOnly ? this.humans : this.online;
  }

  private canPlay(choice: {
    readonly id: Vote;
    readonly minPlayers: number;
    readonly humansOnly?: true;
  }): boolean {
    if (choice.id === 'house' && this.house.length < HOUSE.min) return false;
    return this.playersFor(choice).length >= choice.minPlayers;
  }

  /** Mais votado entre os que cabem no número de jogadores. No empate vale o voto do dono e, depois, a ordem do catálogo. */
  private get leadingVote(): Vote | null {
    const online = this.online;
    const hostVote = online.find((player) => player.id === this.hostId)?.vote;
    let best: { id: Vote; weight: number } | null = null;
    for (const choice of CHOICES) {
      const { id } = choice;
      if (!this.canPlay(choice)) continue;
      const votes = online.filter((player) => player.vote === id).length;
      const weight = votes + (votes > 0 && hostVote === id ? 0.5 : 0);
      if (weight > (best?.weight ?? 0)) best = { id, weight };
    }
    return best?.id ?? null;
  }

  private startWhenReady(): void {
    const humans = this.humans.filter((player) => !player.sitsOut);
    if (!humans.length || !humans.every((player) => player.ready)) return;
    this.advance();
  }

  /** Passa para a próxima etapa. */
  private advance(): void {
    const { tournament } = this;
    if (this.phase === 'playing') return this.skipReveal();
    // Uma partida nova só atrasaria a troca de versão.
    if (this.updating) {
      this.guideUntil = this.resultsUntil = Date.now() + TIMES.updating;
      return;
    }
    if (this.phase === 'lobby') this.prepare();
    else if (this.phase === 'awards') this.backToLobby();
    else if (this.phase === 'lineup') this.openTournamentGame(0);
    else if (this.phase === 'guide') this.start();
    else if (this.phase !== 'results') return;
    else if (tournament && tournament.index + 1 < tournament.games.length)
      this.openTournamentGame(tournament.index + 1);
    else if (!tournament && this.wantsAgain) this.start();
    else this.backToLobby();
  }

  /** O resultado da rodada está na tela, e ninguém tem o que jogar. */
  private get isRevealing(): boolean {
    return this.game?.view(null, Date.now()).phase === 'reveal';
  }

  private skipReveal(): void {
    if (!this.isRevealing) return;
    for (const player of this.players) player.ready = false;
    this.game!.advance(Date.now());
  }

  /** O que a maioria dos prontos pediu no placar. No empate, vale o voto do dono. */
  private get wantsAgain(): boolean {
    const ready = this.humans.filter((player) => player.ready);
    const again = ready.filter((player) => player.again);
    if (again.length * 2 !== ready.length) return again.length * 2 > ready.length;
    return again.some((player) => player.id === this.hostId);
  }

  /** Segue a escolha mais votada. */
  private prepare(): void {
    const choice = this.leadingVote;
    if (!choice) return;
    if (choice === 'tournament') return this.openLineup(TOURNAMENT.standardSize);
    this.gameId = choice === 'random' ? shuffle(this.availableGames, this.random)[0]!.id : choice;
    this.openGuide();
  }

  /** Jogos que cabem no número de jogadores. */
  private get availableGames(): GameInfo[] {
    return GAMES.filter((game) => this.canPlay(game));
  }

  /** Sorteia os jogos do torneio. Com gente bastante, pelo menos um terço é dos que só funcionam em grupo. */
  private openLineup(size: number): void {
    // Nas perguntas da casa o dono só apresenta: no torneio, ele perderia pontos.
    const games = shuffle(
      this.availableGames.filter((game) => game.id !== 'house'),
      this.random,
    );
    const group = games.filter((game) => game.minPlayers > 1).slice(0, Math.ceil(size / 3));
    const others = games.filter((game) => !group.includes(game));
    const lineup = shuffle([...group, ...others].slice(0, size), this.random);
    this.tournament = {
      games: lineup.map((game) => game.id),
      index: 0,
      scores: new Map(),
      rounds: [],
      tally: new Tally(),
    };
    this.phase = 'lineup';
    this.guideUntil = Date.now() + TIMES.guide;
    for (const player of this.players) player.ready = false;
  }

  private openTournamentGame(index: number): void {
    const { games } = this.tournament!;
    const available = this.availableGames.map((game) => game.id);
    // Alguém saiu e o jogo não cabe mais: entra outro no lugar.
    if (!available.includes(games[index]!)) {
      const others = available.filter((id) => !games.includes(id));
      games[index] = shuffle(others, this.random)[0] ?? games[index]!;
    }
    this.tournament!.index = index;
    this.gameId = games[index]!;
    this.results = null;
    this.openGuide();
  }

  /** Mostra o guia do jogo, se o dono não desligou. */
  private openGuide(): void {
    if (!this.settings.options.guide) return this.start();
    this.phase = 'guide';
    this.guideUntil = Date.now() + TIMES.guide;
    this.audienceResult = null;
    for (const watcher of this.audience) watcher.pick = null;
    for (const player of this.players) player.ready = false;
  }

  private start(): void {
    const { gameId } = this;
    const info = GAMES.find((game) => game.id === gameId);
    const everyone = info ? this.playersFor(info).map((player) => player.id) : [];
    // Quem escreveu as perguntas sabe as respostas: só joga se faltar gente.
    const guests = everyone.filter((id) => id !== this.hostId);
    const ids = gameId === 'house' && guests.length > 1 ? guests : everyone;
    // Alguém pode ter saído durante o guia ou o placar.
    if (!gameId || !info || ids.length < info.minPlayers) {
      if (this.tournament && ids.length) return this.openTournamentGame(this.tournament.index);
      return this.backToLobby();
    }
    this.gameBoardKey = this.rosterKey;
    this.gameStartedAt = Date.now();
    this.startedAt ||= this.gameStartedAt;
    this.gameId = gameId;
    this.game = GAME_FACTORIES[gameId](
      {
        players: ids,
        language: this.language,
        rules: this.rulesOf(info),
        speedBonus: this.settings.options.speedBonus,
        draw: (bank, count) => this.draw(bank, count),
        isActive: (id) => this.online.some((player) => player.id === id && !player.sitsOut),
        hasLeft: (id) => this.hasLeft(id),
        house: this.house,
        teamOf: (id) =>
          this.settings.options.teams
            ? (this.players.find((player) => player.id === id)?.team ?? null)
            : null,
        random: this.random,
        hasScreen: () => this.hasScreen,
        toViewers: (update, exceptId) => this.toViewers(update, exceptId),
      },
      Date.now(),
    );
    // Sem o guia ou jogando de novo, as apostas anteriores não valem.
    if (this.phase !== 'guide') for (const watcher of this.audience) watcher.pick = null;
    this.audienceResult = null;
    this.betsUntil = this.gameStartedAt + TIMES.bets;
    this.phase = 'playing';
    this.results = null;
    for (const player of this.players) player.ready = player.sitsOut = false;
  }

  private isInMatch(id: string): boolean {
    return !!this.game?.scores().some((entry) => entry.playerId === id);
  }

  /** Saiu da sala ou da partida. Quem só caiu ainda tem a vaga. */
  private hasLeft(id: string): boolean {
    return !this.players.some((player) => player.id === id && !player.sitsOut);
  }

  /** Quem ficou não basta para o jogo, ou são só robôs. */
  private get isShort(): boolean {
    if (!this.game || this.game.finished) return false;
    const { minPlayers } = GAMES.find((game) => game.id === this.gameId)!;
    const ids = this.game.scores().map(({ playerId }) => playerId);
    const rest = this.players.filter(({ id }) => ids.includes(id) && !this.hasLeft(id));
    return rest.length < minPlayers || rest.every(({ robot }) => robot !== null);
  }

  private finishGame(endedEarly = false): void {
    const { tournament } = this;
    const isLast = tournament?.index === (tournament?.games.length ?? 0) - 1;
    const { tally } = this.game!;
    const scores = tournament
      ? placePoints(this.game!.scores(), TOURNAMENT.firstPlace * (isLast ? 2 : 1))
      : this.game!.scores();
    this.settleBets(scores);
    this.noteParty(scores);
    if (tournament) this.noteTournament(tournament, scores);
    const records: ScoreRecord[] = [];
    for (const { playerId, points } of scores) {
      // Quem saiu no meio também leva os pontos que fez.
      const player = this.personOf(playerId);
      if (!player) continue;
      const { key, name, avatar, color } = player;
      const total = (this.board.get(key)?.points ?? 0) + points;
      this.board.set(key, { name, avatar, color, points: total });
      records.push({ name, avatar, color, points });
      tournament?.scores.set(key, (tournament.scores.get(key) ?? 0) + points);
    }
    const durationMs = Date.now() - this.gameStartedAt;
    if (durationMs >= RANKING.minMs) this.noteRanking();
    this.history.unshift({ gameId: this.gameId!, durationMs, scores: records });
    this.history.splice(HISTORY);
    this.results = {
      gameId: this.gameId!,
      scores,
      durationMs,
      rounds: this.game!.history,
      points: this.game!.explained,
      highlights: tally.highlights(scores.map((entry) => entry.playerId)),
      endedEarly,
    };
    this.game = null;
    for (const player of this.players) player.ready = player.sitsOut = false;
    this.phase = 'results';
    this.resultsUntil = Date.now() + (tournament && !isLast ? TIMES.between : TIMES.results);
  }

  private noteRanking(): void {
    const profileOf = (id: string) => this.personOf(id)?.origin.profile?.id ?? null;
    const isCoop = TAGS_OF[this.gameId!].includes('coop');
    const gains = gainsOf(this.game!.scores(), profileOf, isCoop);
    if (gains.length) this.onMatch(gains);
  }

  private keyOf(id: string): string | null {
    return this.personOf(id)?.key ?? null;
  }

  private personOf(id: string): Player | undefined {
    return [...this.players, ...this.gone].find((player) => player.id === id);
  }

  private noteParty(scores: readonly ScoreEntry[]): void {
    this.partyTally.merge(this.game!.tally, (id) => this.keyOf(id));
    const best = Math.max(...scores.map((entry) => entry.points));
    // Se todos empataram, como nos jogos cooperativos, ninguém venceu.
    if (best <= 0 || scores.every((entry) => entry.points === best)) return;
    for (const { playerId, points } of scores) {
      const key = this.keyOf(playerId);
      if (key !== null && points === best) this.partyTally.add(key, 'gamesWon', 1);
    }
  }

  /** Guarda o jogo no torneio e anota a posição de cada um, que é o que dá os pontos dele. */
  private noteTournament(tournament: Tournament, scores: readonly ScoreEntry[]): void {
    const { tally } = this.game!;
    tournament.tally.merge(tally, (id) => this.keyOf(id));
    const round = new Map<string, number>();
    for (const { playerId, points } of scores) {
      const place = scores.filter((other) => other.points > points).length + 1;
      if (points > 0) tally.add(playerId, 'place', place);
      const key = this.keyOf(playerId);
      if (key === null) continue;
      round.set(key, points);
      if (points > 0 && place === 1) tournament.tally.add(key, 'gamesWon', 1);
    }
    tournament.rounds.push(round);
  }

  private rulesOf({ id, rules }: GameInfo): Record<RuleKey, number> {
    const changed = this.settings.rules[id];
    const valueOf = (key: RuleKey) => changed?.[key] ?? rules[key]?.[0] ?? 0;
    return {
      seconds: valueOf('seconds'),
      discussion: valueOf('discussion'),
      rounds: valueOf('rounds'),
    };
  }

  private changeRule(gameId: GameId, key: RuleKey, value: number): void {
    const range = GAMES.find((game) => game.id === gameId)!.rules[key];
    if (!range || value < range[1] || value > range[2]) return;
    const { rules } = this.settings;
    this.settings = {
      ...this.settings,
      rules: { ...rules, [gameId]: { ...rules[gameId], [key]: value } },
    };
  }

  /** Sorteia só o que a sala ainda não viu. No fim do banco, usa o que resta e recomeça. */
  private draw<T>(bank: readonly T[], count: number): T[] {
    const seen = this.seen.get(bank) ?? new Set();
    const unseen = bank.filter((item) => !seen.has(item));
    const drawn = shuffle(unseen, this.random).slice(0, count);
    if (drawn.length < count) {
      seen.clear();
      const rest = bank.filter((item) => !drawn.includes(item));
      drawn.push(...shuffle(rest, this.random).slice(0, count - drawn.length));
    }
    for (const item of drawn) seen.add(item);
    this.seen.set(bank, seen);
    this.hasNewSeen = true;
    return drawn;
  }

  // ---------- Placares ----------

  private get rosterKey(): string {
    if (!this.settings.options.resetScores) return '*';
    // Quem saiu no meio de uma partida não zera o placar dos outros.
    const keys = [...this.players, ...this.gone].map((player) => player.key);
    return [...new Set(keys)].sort().join('\n');
  }

  private get boardKey(): string {
    const isOver = this.phase === 'playing' || this.phase === 'results';
    return !isOver ? this.rosterKey : this.gameBoardKey;
  }

  /** Placar em uso. Só passa a ser guardado quando recebe pontos. */
  private get board(): Board {
    const key = this.boardKey;
    let board = this.boards.get(key);
    if (!board) {
      board = new Map();
      this.boards.set(key, board);
      const [oldest] = this.boards.keys();
      if (this.boards.size > BOARDS) this.boards.delete(oldest!);
    }
    return board;
  }

  private backToLobby(): void {
    this.phase = 'lobby';
    this.game = null;
    this.gameId = null;
    this.results = null;
    this.tournament = null;
    this.awards = null;
    this.audienceResult = null;
    for (const player of this.players) {
      player.ready = player.sitsOut = false;
      player.vote = null;
    }
  }

  private remove(player: Player, reason: CloseReason): void {
    const { peer } = player;
    player.peer = null;
    player.ready = player.sitsOut = false;
    // Quem volta ao salão escolhe de novo.
    player.vote = null;
    this.players = this.players.filter((item) => item !== player);
    if (reason === 'left' && player.robot === null && this.phase !== 'lobby')
      this.gone = [...this.gone, player].slice(-LIMITS.playersPerRoom);
    if (this.hostId === player.id) this.passHost();
    peer?.close(reason);
    this.settleGame();
  }

  private settleGame(): void {
    if (this.isShort) return this.finishGame(true);
    this.game?.settle(Date.now());
    this.startWhenReady();
  }

  private passHost(): void {
    this.hostId =
      (this.humans[0] ?? this.players.find((player) => player.robot === null))?.id ?? null;
  }

  // ---------- Relógio ----------

  /** Único ponto que envia estado e agenda o próximo prazo. */
  private update(): void {
    if (this.closed) return;
    this.game?.hurry(Date.now());
    if (this.game?.finished) this.finishGame();
    // A revelação acabou pelo tempo: os toques em "Continuar" não valem para a próxima.
    if (this.game && this.players.some((player) => player.ready) && !this.isRevealing)
      for (const player of this.players) player.ready = false;
    this.planRobots();
    if (this.humans.length) this.emptySince = 0;
    else this.emptySince ||= Date.now();
    if (this.almostReady) this.readyUntil ||= Date.now() + TIMES.ready;
    else this.readyUntil = 0;
    this.schedule();
    this.broadcast();
    if (this.hasNewSeen && this.phase !== 'playing') {
      this.hasNewSeen = false;
      this.toKeepers({ type: 'seen', seen: saveSeen(this.seen) });
    }
  }

  private get almostReady(): boolean {
    const { humans } = this;
    if (this.updating || this.phase === 'playing' || this.phase === 'awards') return false;
    if (this.phase === 'lobby' && !this.leadingVote) return false;
    return humans.filter((player) => player.ready).length > humans.length * READY_SHARE;
  }

  /** Marca a hora da próxima jogada de cada robô. */
  private planRobots(): void {
    const now = Date.now();
    for (const { id, robot } of this.players) {
      const move =
        robot !== null && this.game?.scores().some((entry) => entry.playerId === id)
          ? this.game.robotMove(id, ROBOT_SKILL[robot])
          : null;
      if (!move) this.robotMoves.delete(id);
      else if (this.robotMoves.get(id)?.key !== move.key)
        this.robotMoves.set(id, { ...move, at: now + move.delayMs });
    }
  }

  private playRobots(now: number): void {
    for (const [id, move] of [...this.robotMoves]) {
      if (now < move.at || !this.game || this.game.finished) continue;
      // Outra jogada pode ter mudado o jogo nesta mesma volta.
      const player = this.players.find((item) => item.id === id);
      const current = player && this.game.robotMove(id, ROBOT_SKILL[player.robot!]);
      this.robotMoves.delete(id);
      if (current?.key === move.key) this.game.act(id, move.action(), now);
    }
  }

  private schedule(): void {
    clearTimeout(this.timer);
    const deadlines: number[] = [];
    if (this.game) deadlines.push(this.game.deadline);
    for (const { at } of this.robotMoves.values()) deadlines.push(at);
    if (this.phase === 'results') deadlines.push(this.resultsUntil);
    if (this.phase === 'awards') deadlines.push(this.awardsUntil);
    if (this.phase === 'playing' && this.audience.length && this.betsUntil > Date.now())
      deadlines.push(this.betsUntil);
    for (const { peer, offlineSince } of this.audience)
      if (!peer) deadlines.push(offlineSince + TIMES.seat);
    if (this.phase === 'guide' || this.phase === 'lineup') deadlines.push(this.guideUntil);
    if (this.readyUntil) deadlines.push(this.readyUntil);
    if (this.emptySince) deadlines.push(this.emptySince + TIMES.empty);
    for (const player of this.players) {
      if (player.peer || player.robot !== null) continue;
      deadlines.push(player.offlineSince + TIMES.seat);
      if (player.id === this.hostId && this.humans.length)
        deadlines.push(player.offlineSince + TIMES.host);
    }
    if (!deadlines.length) return;
    this.timer = setTimeout(() => this.tick(), Math.max(0, Math.min(...deadlines) - Date.now()));
  }

  /** Um erro no jogo encerra só a partida desta sala: sem isto, ele derrubaria o servidor inteiro. */
  private tick(): void {
    try {
      this.step();
    } catch (error) {
      console.error(`Could not move the match of ${this.gameId}:`, error);
      this.robotMoves.clear();
      try {
        if (this.game) this.finishGame(true);
        this.update();
      } catch (failure) {
        console.error('Could not end the match:', failure);
        this.close('room_expired');
      }
    }
  }

  private step(): void {
    const now = Date.now();
    if (this.emptySince && now >= this.emptySince + TIMES.empty) return this.close('room_expired');
    for (const player of [...this.players]) {
      if (player.peer || player.robot !== null) continue;
      if (now >= player.offlineSince + TIMES.seat) this.remove(player, 'left');
      else if (
        player.id === this.hostId &&
        this.humans.length &&
        now >= player.offlineSince + TIMES.host
      )
        this.passHost();
    }
    for (const watcher of [...this.audience])
      if (!watcher.peer && now >= watcher.offlineSince + TIMES.seat) this.dismiss(watcher, 'left');
    this.playRobots(now);
    if (this.game && now >= this.game.deadline) {
      this.game.advance(now);
      // A etapa nova pode começar com quem ela espera já fora da sala.
      if (!this.game.finished) this.game.settle(now);
    }
    const until =
      this.phase === 'results'
        ? this.resultsUntil
        : this.phase === 'awards'
          ? this.awardsUntil
          : this.guideUntil;
    const isWaiting = this.phase !== 'playing' && this.phase !== 'lobby';
    if ((isWaiting && now >= until) || (this.readyUntil && now >= this.readyUntil)) {
      this.readyUntil = 0;
      this.advance();
    }
    this.update();
  }

  // ---------- Visões ----------

  private playerOf(peer: Peer): Player | undefined {
    return this.players.find((player) => player.peer === peer);
  }

  private *peers(): Generator<Peer, void> {
    yield* [...this.screens.values(), ...this.viewers, ...this.people];
  }

  /** Os aparelhos conectados, de quem joga e da plateia. */
  private get people(): Peer[] {
    return [...this.players, ...this.audience].flatMap(({ peer }) => peer ?? []);
  }

  private broadcast(): void {
    const watching = [...this.screens.values(), ...this.viewers];
    const room = watching.length ? this.view(null) : null;
    if (room) for (const peer of watching) peer.send({ type: 'state', room });
    for (const { id, peer } of [...this.players, ...this.audience])
      peer?.send({ type: 'state', room: this.view(id) });
  }

  private view(viewer: string | null): RoomView {
    const now = Date.now();
    const board = this.boards.get(this.boardKey);
    const playing = this.phase === 'playing';
    return {
      code: this.code,
      access: this.access,
      language: this.language,
      hasScreen: this.hasScreen,
      lightReason: this.lightScreens.values().next().value ?? null,
      updating: this.updating,
      updateMs: this.updateMs?.() ?? null,
      phase: this.phase,
      guideMs:
        this.phase === 'guide' || this.phase === 'lineup'
          ? Math.max(0, this.guideUntil - now)
          : null,
      you: viewer,
      players: this.players.map((player) => ({
        id: player.id,
        name: player.name,
        tag: player.origin.profile?.tag ?? null,
        avatar: player.avatar,
        color: player.color,
        connected: player.peer !== null || player.robot !== null,
        sitsOut: player.sitsOut,
        leavesInMs:
          player.peer || player.robot !== null
            ? null
            : Math.max(0, player.offlineSince + TIMES.seat - now),
        ready: player.ready || player.robot !== null,
        again: player.ready && player.again,
        host: player.id === this.hostId,
        score: board?.get(player.key)?.points ?? 0,
        vote: player.vote,
        team: this.settings.options.teams ? player.team : null,
        robot: player.robot,
      })),
      former: this.gone.map(({ id, name, avatar, color }) => ({ id, name, avatar, color })),
      audience: this.audience.map(({ id, name, avatar, peer, score, pick, origin }) => ({
        id,
        name,
        tag: origin.profile?.tag ?? null,
        avatar,
        connected: peer !== null,
        score,
        hasPicked: pick !== null,
      })),
      houseCount: this.house.length,
      house: viewer !== null && viewer === this.hostId ? this.house : null,
      betsMs: this.betsMs,
      yourPick: this.audience.find((watcher) => watcher.id === viewer)?.pick ?? null,
      audienceResult: this.audienceResult,
      awards: this.awards,
      leadingVote: this.phase === 'lobby' ? this.leadingVote : null,
      selectedGame: this.gameId,
      startsInMs: this.readyUntil ? Math.max(0, this.readyUntil - now) : null,
      tournament: this.tournament && {
        games: this.tournament.games,
        index: this.tournament.index,
        scores: this.players.map((player) => ({
          playerId: player.id,
          points: this.tournament!.scores.get(player.key) ?? 0,
        })),
        rounds: this.tournament.rounds.map((round) =>
          this.players.map((player) => ({
            playerId: player.id,
            points: round.get(player.key) ?? 0,
          })),
        ),
        highlights: this.tournament.tally.highlights(
          this.players.map((player) => player.id),
          (id) => this.keyOf(id)!,
        ),
      },
      game: this.game?.view(viewer, now) ?? null,
      elapsedMs: this.startedAt ? now - this.startedAt : null,
      settings: this.settings,
      match: this.game && {
        elapsedMs: now - this.gameStartedAt,
        rounds: this.game.history,
        points: this.game.explained,
      },
      results: this.results,
      history: playing ? [] : this.history,
      savedBoards: playing
        ? []
        : [...this.boards.values()]
            .filter((item) => item !== board && item.size)
            .map((item) => [...item.values()].sort((a, b) => b.points - a.points))
            .reverse(),
    };
  }
}
