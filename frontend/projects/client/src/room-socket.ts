import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { type FormerPlayer, LIMITS, type GameId } from '@muvuki/shared';
import { addStroke } from './drawing';
import { hasLongWord } from './long-word';
import { PageVersion } from './page-version';
import type {
  ChatMessage,
  ClientMessage,
  CloseReason,
  ErrorCode,
  GameAction,
  HouseQuestion,
  Reaction,
  RoomView,
  SeenQuestions,
  ServerMessage,
} from '@muvuki/shared';

/** Papel deste app: decide a mensagem de retomada e onde a sessão fica guardada. */
export const CLIENT_ROLE = new InjectionToken<'screen' | 'player'>('CLIENT_ROLE');

/** Além dos erros do servidor: sem falar com ele, ou com a página abrindo e só a conexão da sala bloqueada. */
export type ClientError = ErrorCode | 'unreachable' | 'socket_blocked';

interface Session {
  readonly code: string;
  readonly token: string;
}

const SEEN_KEY = 'muvuki.seen';
const HOUSE_KEY = 'muvuki.house';
/** Quanto uma reação fica no painel, e quantas cabem ao mesmo tempo. */
export const REACTION_MS = 3_500;
const REACTIONS_KEY = 'muvuki.reactions';
const REACTIONS_SHOWN = 16;
/** Quanto uma mensagem do chat fica à vista. No aparelho é só um aviso. */
const CHAT_MS = { screen: 9_000, player: 4_000 };
const RETRY_MS = [500, 1_000, 2_000, 4_000, 8_000];
/** Tentativas da primeira conexão antes de avisar que ela não abre. */
const FIRST_RETRIES = 3;
/** Dois toques iguais antes disto são um só. */
export const DOUBLE_TAP_MS = 350;
/** Sem resposta nesse tempo, a conexão ficou presa e começa de novo. */
const CONNECT_TIMEOUT_MS = 8_000;
/** Durante a troca de versão o servidor volta em segundos. */
const UPDATE_RETRY_MS = 1_500;
/** Sem resposta nesse tempo, a rede caiu em silêncio e a conexão é refeita. */
const RESUME_CHECK_MS = 3_000;

function readShowsReactions(): boolean {
  try {
    return localStorage.getItem(REACTIONS_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Conexão com a sala. O servidor manda o estado inteiro a cada mudança; aqui só se guarda o último. */
@Injectable({ providedIn: 'root' })
export class RoomSocket {
  private readonly role = inject(CLIENT_ROLE);
  private readonly version = inject(PageVersion);
  private readonly storageKey = `muvuki.${this.role}`;
  private socket: WebSocket | null = null;
  private opening: ClientMessage | null = null;
  private retries = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private connectTimer: ReturnType<typeof setTimeout> | undefined;
  private answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Cópia da sessão para navegadores que bloqueiam o armazenamento. */
  private memory: Session | null = null;

  readonly room = signal<RoomView | null>(null);
  /** `performance.now()` do último estado: base das contagens regressivas. */
  readonly receivedAt = signal(0);
  /** `performance.now()` da queda da conexão. */
  readonly droppedAt = signal(0);
  readonly status = signal<'idle' | 'connecting' | 'online' | 'reconnecting'>('idle');
  readonly error = signal<ClientError | null>(null);
  readonly closed = signal<CloseReason | null>(null);
  /** O painel recebe ou, sem ela, os aparelhos. */
  readonly reactions = signal<
    readonly { readonly id: number; readonly playerId: string; readonly reaction: Reaction }[]
  >([]);
  private reactionCount = 0;
  /** Do perfil, em qualquer aparelho dele. Nulo para quem joga sem perfil. */
  readonly favorites = signal<readonly GameId[] | null>(null);
  readonly chat = signal<readonly ChatMessage[]>([]);
  /** As que acabaram de chegar, para o painel e o aviso do aparelho mostrarem por um instante. */
  readonly recentChat = signal<readonly ChatMessage[]>([]);
  /** Pessoas que este aparelho silenciou no chat, enquanto durar a sala. */
  readonly muted = signal<ReadonlySet<string>>(new Set());
  /** Escolha deste aparelho: ver ou não as reações dos outros. */
  readonly showsReactions = signal(readShowsReactions());
  /** Sala que esta página só assiste, sem sessão guardada. */
  watched: string | null = null;
  readonly you = computed(
    () => this.room()?.players.find((player) => player.id === this.room()?.you) ?? null,
  );

  /** Sem painel na sala, o aparelho mostra também o que ficaria nele. */
  readonly hasScreen = computed(() => this.room()?.hasScreen ?? true);

  /** Preenchido em vez de `you` para quem está na plateia. */
  readonly watcher = computed(
    () => this.room()?.audience.find((person) => person.id === this.room()?.you) ?? null,
  );

  /** Conta as conexões abertas: o que foi enviado na anterior pode ter se perdido. */
  readonly connection = signal(0);
  private lastOnce = { key: '', at: 0 };

  constructor() {
    // Aparelho desbloqueado ou rede de volta: tenta na hora, sem esperar o intervalo.
    const wake = () => {
      if (document.visibilityState !== 'visible' || !this.session()) return;
      if (this.status() === 'reconnecting') this.open();
      else if (this.status() === 'online') this.verify();
    };
    document.addEventListener('visibilitychange', wake);
    addEventListener('online', wake);
  }

  /** Alguém com nome comprido: no aparelho, os nomes da mesa ganham uma linha só deles. */
  hasLongName(seats: readonly { playerId: string }[]): boolean {
    if (this.role === 'screen') return false;
    return seats.some(({ playerId }) =>
      hasLongWord(this.room()?.players.find(({ id }) => id === playerId)?.name),
    );
  }

  /** Cinza para os robôs do jogo solo e para quem foi expulso. */
  colorOf(id: string): string {
    const player = this.personOf(id);
    return `var(--muvuki-player-${player?.color ?? 0})`;
  }

  nameOf(id: string, bot: (index: string) => string): string {
    // Adversários do jogo solo.
    if (id.startsWith('bot')) return bot(id.slice(3));
    return this.personOf(id)?.name ?? '';
  }

  /** Quem joga ou quem já saiu da sala, mas ainda aparece nos placares. */
  private personOf(id: string): FormerPlayer | undefined {
    const room = this.room();
    return [...(room?.players ?? []), ...(room?.former ?? [])].find((item) => item.id === id);
  }

  /** Sessão guardada, se for da sala pedida (ou de qualquer uma, sem código). */
  session(code?: string): Session | null {
    let session = this.memory;
    try {
      session = JSON.parse(localStorage.getItem(this.storageKey) ?? 'null') ?? session;
    } catch {
      // Armazenamento bloqueado: vale a cópia em memória.
    }
    return session && (!code || session.code === code) ? session : null;
  }

  /** Perguntas que já saíram nas festas desta tela. */
  seenQuestions(): SeenQuestions | undefined {
    try {
      return JSON.parse(localStorage.getItem(SEEN_KEY) ?? 'null') ?? undefined;
    } catch {
      return undefined;
    }
  }

  /** Perguntas da casa guardadas nesta tela. */
  houseQuestions(): readonly HouseQuestion[] | undefined {
    try {
      return JSON.parse(localStorage.getItem(HOUSE_KEY) ?? 'null') ?? undefined;
    } catch {
      return undefined;
    }
  }

  /** Abre a conexão com a mensagem de entrada; sem ela, retoma a sessão guardada. */
  connect(message?: ClientMessage): void {
    this.error.set(null);
    this.closed.set(null);
    this.opening = message ?? null;
    this.retries = 0;
    this.status.set('connecting');
    this.open();
  }

  /** Assiste à partida como o painel a vê. */
  watch(code: string): void {
    this.watched = code;
    this.connect();
  }

  /** Se a mensagem saiu: sem conexão, ela se perde. */
  send(message: ClientMessage): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.error.set(null);
    this.socket.send(JSON.stringify(message));
    return true;
  }

  /** Um toque duplo vale um só, mesmo quando o botão da tela seguinte aparece no mesmo lugar. */
  sendOnce(message: ClientMessage): void {
    // No "Pronto", o segundo toque já seria o de desistir.
    const key = message.type === 'ready' ? message.type : JSON.stringify(message);
    const now = performance.now();
    const isRepeat = key === this.lastOnce.key && now - this.lastOnce.at < DOUBLE_TAP_MS;
    if (!isRepeat && this.send(message)) this.lastOnce = { key, at: now };
  }

  /** Sai da sala. A sessão some já: a página pode fechar antes da resposta. */
  leave(): void {
    if (this.send({ type: 'player.leave' })) this.store(null);
    else this.end();
  }

  toggleFavorite(gameId: GameId): void {
    const favorites = this.favorites();
    if (!favorites) return;
    const isFavorite = !favorites.includes(gameId);
    // A estrela muda na hora; a resposta do servidor confirma ou desfaz.
    this.favorites.set(
      isFavorite ? [...favorites, gameId] : favorites.filter((id) => id !== gameId),
    );
    this.send({ type: 'favorite', gameId, isFavorite });
  }

  /** Se a jogada saiu. Sem nenhuma resposta, a conexão pode ter caído em silêncio. */
  act(action: GameAction): boolean {
    const isSent = this.send({ type: 'game.action', action });
    if (isSent && !action.type.startsWith('stroke')) this.expectAnswer();
    return isSent;
  }

  private expectAnswer(): void {
    const before = this.receivedAt();
    clearTimeout(this.answerTimer);
    this.answerTimer = setTimeout(() => {
      if (this.receivedAt() === before && this.status() === 'online') this.verify();
    }, RESUME_CHECK_MS);
  }

  /** Para o que custa caro repetir, como comprar uma carta. */
  actOnce(action: GameAction): void {
    this.sendOnce({ type: 'game.action', action });
  }

  private open(): void {
    clearTimeout(this.retryTimer);
    this.detach();
    const session = this.session();
    const message =
      this.opening ??
      (this.watched
        ? {
            type: 'screen.watch' as const,
            code: this.watched,
            token: this.playerToken(this.watched),
          }
        : session && this.resumeMessage(session));
    if (!message) return this.end();

    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    );
    this.socket = socket;
    socket.onopen = () => socket.send(JSON.stringify(message));
    socket.onmessage = (event) => this.receive(JSON.parse(event.data as string) as ServerMessage);
    socket.onclose = () => this.retry();
    this.connectTimer = setTimeout(() => {
      this.detach();
      this.retry();
    }, CONNECT_TIMEOUT_MS);
  }

  /** Quem assiste já está na sala: a sessão do aparelho dispensa a senha dela. */
  private playerToken(code: string): string | undefined {
    try {
      const session = JSON.parse(localStorage.getItem('muvuki.player') ?? 'null') as Session | null;
      return session?.code === code ? session.token : undefined;
    } catch {
      return undefined;
    }
  }

  toggleReactions(): void {
    this.showsReactions.update((shows) => !shows);
    try {
      localStorage.setItem(REACTIONS_KEY, this.showsReactions() ? 'on' : 'off');
    } catch {
      // Armazenamento bloqueado: vale até a página fechar.
    }
  }

  toggleMute(playerId: string): void {
    this.muted.update((muted) => {
      const next = new Set(muted);
      if (!next.delete(playerId)) next.add(playerId);
      return next;
    });
  }

  private resumeMessage({ code, token }: Session): ClientMessage {
    return { type: this.role === 'screen' ? 'screen.join' : 'player.resume', code, token };
  }

  private receive(message: ServerMessage): void {
    clearTimeout(this.connectTimer);
    switch (message.type) {
      case 'welcome':
        this.opening = null;
        this.retries = 0;
        this.connection.update((count) => count + 1);
        if (!this.watched) this.store({ code: message.code, token: message.token });
        this.chat.set([]);
        this.favorites.set(null);
        this.version.follow(message.version);
        break;
      case 'state':
        this.receivedAt.set(performance.now());
        this.room.set(message.room);
        this.status.set('online');
        break;
      case 'stroke':
        this.room.update((room) => {
          const game = room?.game;
          if (!room || game?.id !== 'draw' || game.round !== message.round) return room;
          return { ...room, game: { ...game, strokes: addStroke(game.strokes, message) } };
        });
        break;
      case 'reaction': {
        const { playerId, reaction } = message;
        const id = ++this.reactionCount;
        this.reactions.update((list) => [
          ...list.slice(1 - REACTIONS_SHOWN),
          { id, playerId, reaction },
        ]);
        setTimeout(
          () => this.reactions.update((list) => list.filter((item) => item.id !== id)),
          REACTION_MS,
        );
        break;
      }
      case 'favorites':
        this.favorites.set(message.gameIds);
        break;
      case 'chats':
        this.chat.set(message.messages);
        break;
      case 'chat': {
        const { id } = message.message;
        this.chat.update((list) => [...list, message.message].slice(-LIMITS.chatHistory));
        this.recentChat.update((list) => [...list.slice(-1), message.message]);
        setTimeout(
          () => this.recentChat.update((list) => list.filter((item) => item.id !== id)),
          CHAT_MS[this.role],
        );
        break;
      }
      case 'seen':
        try {
          localStorage.setItem(SEEN_KEY, JSON.stringify(message.seen));
        } catch {
          // Armazenamento bloqueado: a próxima festa pode repetir perguntas.
        }
        break;
      case 'house':
        try {
          localStorage.setItem(HOUSE_KEY, JSON.stringify(message.questions));
        } catch {
          // Armazenamento bloqueado: as perguntas valem só para esta sala.
        }
        break;
      case 'error':
        // A sala não passou para a versão nova.
        if (message.code === 'room_not_found' && this.room()?.updating) {
          this.closed.set('server_restart');
          return this.end();
        }
        this.error.set(message.code);
        // Fora de `online`, o erro responde à entrada ou à retomada: não há o que tentar de novo.
        if (this.status() !== 'online') this.end();
        break;
      case 'closed':
        // Deploy do servidor derruba as salas; os demais motivos também são definitivos.
        this.closed.set(message.reason);
        this.end(message.reason === 'replaced');
    }
  }

  private retry(): void {
    this.socket = null;
    clearTimeout(this.connectTimer);
    if (!this.room() && this.retries >= FIRST_RETRIES) return void this.giveUp();
    if (this.status() !== 'reconnecting') this.droppedAt.set(performance.now());
    this.status.set('reconnecting');
    const next = RETRY_MS[Math.min(this.retries++, RETRY_MS.length - 1)]!;
    const delay = this.room()?.updating ? Math.min(next, UPDATE_RETRY_MS) : next;
    this.retryTimer = setTimeout(() => this.open(), delay);
  }

  /** Diz se faltou internet ou se só a conexão da sala não abre, como em alguns navegadores de TV. */
  private async giveUp(): Promise<void> {
    this.end(true);
    const canReach = await fetch('/api/health', { cache: 'no-store' }).then(
      (answer) => answer.ok,
      () => false,
    );
    if (this.status() === 'idle') this.error.set(canReach ? 'socket_blocked' : 'unreachable');
  }

  /** Ao voltar do bloqueio, o socket pode parecer aberto sem estar. Qualquer resposta serve. */
  private verify(): void {
    const socket = this.socket;
    const before = this.receivedAt();
    const you = this.you();
    if (!socket || !(you || this.watcher())) return;
    this.send({ type: 'ready', ready: you?.ready ?? false });
    setTimeout(() => {
      if (this.socket === socket && this.receivedAt() === before) this.open();
    }, RESUME_CHECK_MS);
  }

  private end(keepSession = false): void {
    clearTimeout(this.retryTimer);
    clearTimeout(this.answerTimer);
    this.detach();
    this.opening = null;
    if (!keepSession && !this.watched) this.store(null);
    this.muted.set(new Set());
    this.room.set(null);
    this.status.set('idle');
  }

  private detach(): void {
    clearTimeout(this.connectTimer);
    if (!this.socket) return;
    this.socket.onopen = this.socket.onmessage = this.socket.onclose = null;
    this.socket.close();
    this.socket = null;
  }

  private store(session: Session | null): void {
    this.memory = session;
    try {
      if (session) localStorage.setItem(this.storageKey, JSON.stringify(session));
      else localStorage.removeItem(this.storageKey);
    } catch {
      // Armazenamento bloqueado: só se perde a retomada após recarregar a página.
    }
  }
}
