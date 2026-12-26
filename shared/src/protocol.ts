// Contrato entre servidor, TV e celular. Só tipos e constantes: os clientes não carregam o validador.

export const LIMITS = {
  playersPerRoom: 8,
  screensPerRoom: 4,
  rooms: 25,
  roomsPerIp: 3,
  connections: 300,
  connectionsPerIp: 40,
  messagesPerSecond: 10,
  messageBytes: 4096,
  nameLength: 14,
  clueLength: 24,
} as const;

/** Sem I, O, 0 e 1, que se confundem na TV. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 5;

/** Cada avatar é um SVG em `frontend/projects/client/avatars`: a fonte das TVs não tem emojis. */
export const AVATARS = [
  'octopus',
  'fox',
  'frog',
  'panda',
  'lion',
  'tiger',
  'monkey',
  'pig',
  'rabbit',
  'bear',
  'koala',
  'chicken',
  'unicorn',
  'dragon',
  'alien',
  'robot',
] as const;
export type Avatar = (typeof AVATARS)[number];

export type GameId = 'guess' | 'impostor' | 'reflex';

export interface GameInfo {
  readonly id: GameId;
  readonly name: string;
  readonly description: string;
  readonly minPlayers: number;
}

export const GAMES: readonly GameInfo[] = [
  {
    id: 'guess',
    name: 'Palpite',
    description: 'Chute o número mais perto da resposta.',
    minPlayers: 1,
  },
  {
    id: 'impostor',
    name: 'Impostor',
    description: 'Todos sabem a palavra, menos um. Descubra quem.',
    minPlayers: 3,
  },
  {
    id: 'reflex',
    name: 'Reflexo',
    description: 'Toque assim que a tela mudar de cor.',
    minPlayers: 1,
  },
];

// ---------- Cliente para servidor ----------

export type GameAction =
  | { readonly type: 'guess'; readonly value: number }
  | { readonly type: 'seen' }
  | { readonly type: 'clue'; readonly text: string }
  | { readonly type: 'accuse'; readonly playerId: string }
  | { readonly type: 'word'; readonly word: string }
  /** `reactionMs` nulo: tocou antes da hora. O tempo é medido no celular, para a internet não decidir. */
  | { readonly type: 'tap'; readonly round: number; readonly reactionMs: number | null };

export type ClientMessage =
  | { readonly type: 'screen.create' }
  | { readonly type: 'screen.join'; readonly code: string; readonly token?: string | undefined }
  | {
      readonly type: 'player.join';
      readonly code: string;
      readonly name: string;
      readonly avatar: Avatar;
    }
  | { readonly type: 'player.resume'; readonly code: string; readonly token: string }
  | { readonly type: 'player.leave' }
  | { readonly type: 'vote'; readonly gameId: GameId }
  | { readonly type: 'ready'; readonly ready: boolean }
  | { readonly type: 'host.start' }
  | { readonly type: 'host.kick'; readonly playerId: string }
  | { readonly type: 'host.lobby' }
  | { readonly type: 'game.action'; readonly action: GameAction };

// ---------- Servidor para cliente ----------

export type ErrorCode =
  | 'invalid_message'
  | 'room_not_found'
  | 'room_full'
  | 'screens_full'
  | 'name_taken'
  | 'server_full'
  | 'too_many_rooms'
  | 'session_expired'
  | 'clue_reveals_word';

export type CloseReason = 'kicked' | 'left' | 'room_expired' | 'replaced' | 'server_restart';

export type ServerMessage =
  | { readonly type: 'welcome'; readonly code: string; readonly token: string }
  | { readonly type: 'state'; readonly room: RoomView }
  | { readonly type: 'error'; readonly code: ErrorCode }
  | { readonly type: 'closed'; readonly reason: CloseReason };

export interface PlayerView {
  readonly id: string;
  readonly name: string;
  readonly avatar: Avatar;
  /** De 1 a 8, igual a `--muvuki-player-N`. */
  readonly color: number;
  readonly connected: boolean;
  readonly ready: boolean;
  readonly host: boolean;
  readonly score: number;
  readonly vote: GameId | null;
}

export interface RoomView {
  readonly code: string;
  readonly phase: 'lobby' | 'playing' | 'results';
  readonly players: readonly PlayerView[];
  /** Nulo na TV. */
  readonly you: string | null;
  readonly selectedGame: GameId | null;
  readonly game: GameView | null;
  readonly results: { readonly gameId: GameId; readonly scores: readonly ScoreEntry[] } | null;
}

export interface ScoreEntry {
  readonly playerId: string;
  readonly points: number;
}

interface GameViewBase {
  /** Falso na TV e para quem entrou com o jogo em andamento. */
  readonly participating: boolean;
  readonly players: readonly string[];
  /** Tempo até a próxima etapa. Nulo quando revelá-lo estragaria o jogo. */
  readonly remainingMs: number | null;
}

export interface GuessView extends GameViewBase {
  readonly id: 'guess';
  readonly phase: 'answering' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly question: string;
  readonly unit: string;
  readonly answered: readonly string[];
  readonly yourGuess: number | null;
  readonly result: {
    readonly answer: number;
    readonly entries: readonly (ScoreEntry & { readonly guess: number | null })[];
  } | null;
}

export interface ImpostorView extends GameViewBase {
  readonly id: 'impostor';
  readonly phase: 'secret' | 'clues' | 'discussion' | 'voting' | 'lastChance' | 'reveal';
  readonly category: string;
  /** Só o próprio jogador recebe. Na TV é sempre nulo. */
  readonly secret: { readonly impostor: boolean; readonly word: string | null } | null;
  readonly done: readonly string[];
  readonly turn: string | null;
  readonly clues: readonly { readonly playerId: string; readonly text: string | null }[];
  readonly yourVote: string | null;
  /** Só o impostor recebe, na última chance. */
  readonly options: readonly string[] | null;
  readonly suspect: string | null;
  readonly result: {
    readonly impostorId: string;
    readonly word: string;
    readonly caught: boolean;
    readonly guessedWord: boolean;
    readonly votes: readonly { readonly from: string; readonly to: string }[];
    readonly entries: readonly ScoreEntry[];
  } | null;
}

export interface ReflexView extends GameViewBase {
  readonly id: 'reflex';
  readonly phase: 'waiting' | 'go' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly tapped: readonly string[];
  readonly result:
    | readonly (ScoreEntry & { readonly reactionMs: number | null; readonly falseStart: boolean })[]
    | null;
}

export type GameView = GuessView | ImpostorView | ReflexView;
