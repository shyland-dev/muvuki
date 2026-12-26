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

export const GAME_IDS = [
  'guess',
  'impostor',
  'reflex',
  'lastcard',
  'blackjack',
  'higher',
  'quiz',
  'word',
  'sequence',
  'math',
  'colors',
  'likely',
] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface GameInfo {
  readonly id: GameId;
  readonly name: string;
  readonly description: string;
  readonly minPlayers: number;
}

const game = (id: GameId, name: string, description: string, minPlayers = 1): GameInfo => ({
  id,
  name,
  description,
  minPlayers,
});

export const GAMES: readonly GameInfo[] = [
  game('guess', 'Palpite', 'Chute o número mais perto da resposta.'),
  game('quiz', 'Sabichão', 'Quatro opções, uma certa. Responda rápido.'),
  game('lastcard', 'Última Carta', 'Combine cor ou valor e fique sem cartas primeiro.'),
  game('blackjack', 'Vinte e Um', 'Chegue perto de 21 e vença a banca.'),
  game('higher', 'Maior ou Menor', 'Adivinhe se a próxima carta sobe ou desce.'),
  game('word', 'Palavra Secreta', 'Descubra a palavra de 5 letras em 6 tentativas.'),
  game('reflex', 'Reflexo', 'Toque assim que a tela mudar de cor.'),
  game('sequence', 'Sequência', 'Decore as cores e repita. Cada rodada cresce.'),
  game('math', 'Conta Rápida', 'Faça a conta de cabeça antes dos outros.'),
  game('colors', 'Cor Trocada', 'Escolha a cor da tinta, não a palavra escrita.'),
  game('impostor', 'Impostor', 'Todos sabem a palavra, menos um. Descubra quem.', 3),
  game('likely', 'Quem é mais...', 'Votem em quem combina com a frase.', 3),
];

/** Tintas do Cor Trocada, da Sequência e da Última Carta: o índice é o de `--muvuki-ink-N`. */
export const INKS = [
  { name: 'Vermelho' },
  { name: 'Azul' },
  { name: 'Verde' },
  { name: 'Amarelo' },
] as const;

export interface SuitCard {
  /** 0 espadas, 1 copas, 2 paus, 3 ouros. */
  readonly suit: number;
  /** De 2 a 14: valete 11, dama 12, rei 13, ás 14. */
  readonly rank: number;
}

export interface ColorCard {
  readonly id: number;
  /** Índice em `INKS`. Nulo nos curingas. */
  readonly color: number | null;
  readonly value:
    | '0'
    | '1'
    | '2'
    | '3'
    | '4'
    | '5'
    | '6'
    | '7'
    | '8'
    | '9'
    | 'skip'
    | 'reverse'
    | 'draw2'
    | 'wild'
    | 'wild4';
}

/** Tempo de cada cor na apresentação da Sequência, depois de 1 s de espera. */
export const SEQUENCE_STEP_MS = 700;
export const WORD_LENGTH = 5;
export const WORD_TRIES = 6;

// ---------- Cliente para servidor ----------

export type GameAction =
  | { readonly type: 'guess'; readonly value: number }
  | { readonly type: 'seen' }
  | { readonly type: 'clue'; readonly text: string }
  | { readonly type: 'accuse'; readonly playerId: string }
  | { readonly type: 'word'; readonly word: string }
  /** `reactionMs` nulo: tocou antes da hora. O tempo é medido no celular, para a internet não decidir. */
  | { readonly type: 'tap'; readonly round: number; readonly reactionMs: number | null }
  | { readonly type: 'choose'; readonly round: number; readonly option: number }
  /** `color`: a cor escolhida, só nos curingas. */
  | { readonly type: 'card.play'; readonly cardId: number; readonly color: number | null }
  | { readonly type: 'card.draw' }
  | { readonly type: 'card.pass' }
  | { readonly type: 'hit' }
  | { readonly type: 'stand' }
  | { readonly type: 'sequence'; readonly values: readonly number[] };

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

export interface TimedEntry extends ScoreEntry {
  /** Quanto a resposta demorou a chegar ao servidor. Entre quem acerta, quem envia antes ganha mais. */
  readonly timeMs: number | null;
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
    readonly entries: readonly (TimedEntry & { readonly guess: number | null })[];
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

export type ChoiceGameId = 'quiz' | 'math' | 'colors' | 'higher' | 'likely';

/** Todos os jogos de escolher uma opção. */
export interface ChoiceView extends GameViewBase {
  readonly id: 'choice';
  readonly gameId: ChoiceGameId;
  readonly phase: 'answering' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly prompt: string;
  readonly options: readonly string[];
  /** As opções são ids de jogadores. */
  readonly optionsArePlayers: boolean;
  /** Tinta em que `prompt` é escrito. */
  readonly ink: number | null;
  readonly card: SuitCard | null;
  readonly nextCard: SuitCard | null;
  readonly answered: readonly string[];
  readonly yourChoice: number | null;
  readonly result: {
    readonly correct: readonly number[];
    readonly entries: readonly (TimedEntry & { readonly choice: number | null })[];
  } | null;
}

export interface LastCardView extends GameViewBase {
  readonly id: 'lastcard';
  readonly phase: 'playing' | 'reveal';
  /** Na ordem da mesa. No jogo solo, os robôs são `bot1` e `bot2`. */
  readonly seats: readonly { readonly playerId: string; readonly cards: number }[];
  readonly turn: string | null;
  readonly direction: 1 | -1;
  readonly top: ColorCard;
  /** Cor em jogo: difere da carta quando ela é um curinga. */
  readonly color: number;
  readonly lastMove: {
    readonly playerId: string;
    readonly type: 'play' | 'draw';
    /** Compradas por `victimId` ou, na compra, por quem jogou. */
    readonly cards: number;
    /** Quem perdeu a vez. */
    readonly victimId: string | null;
  } | null;
  /** Só o próprio jogador recebe. Na TV é sempre vazia. */
  readonly hand: readonly (ColorCard & { readonly playable: boolean })[];
  readonly canDraw: boolean;
  readonly canPass: boolean;
  readonly winnerId: string | null;
}

export interface BlackjackHand {
  readonly playerId: string;
  readonly cards: readonly SuitCard[];
  readonly total: number;
  readonly status: 'playing' | 'stand' | 'bust';
  readonly points: number | null;
}

export interface BlackjackView extends GameViewBase {
  readonly id: 'blackjack';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Só a primeira carta até o fim da rodada. */
  readonly dealer: readonly SuitCard[];
  readonly dealerTotal: number;
  readonly hands: readonly BlackjackHand[];
}

export interface SequenceView extends GameViewBase {
  readonly id: 'sequence';
  readonly phase: 'show' | 'input' | 'reveal';
  readonly round: number;
  readonly length: number;
  /** Nula enquanto os jogadores repetem. */
  readonly sequence: readonly number[] | null;
  readonly alive: readonly string[];
  readonly done: readonly string[];
}

/** 2: lugar certo; 1: outro lugar; 0: não existe. */
export type WordMark = 0 | 1 | 2;

export interface WordView extends GameViewBase {
  readonly id: 'word';
  readonly phase: 'answering' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly boards: readonly {
    readonly playerId: string;
    readonly marks: readonly (readonly WordMark[])[];
    readonly solved: boolean;
    readonly timeMs: number | null;
    readonly points: number | null;
  }[];
  /** Só o próprio jogador recebe. */
  readonly yourTries: readonly string[];
  readonly word: string | null;
}

export type GameView =
  | GuessView
  | ImpostorView
  | ReflexView
  | ChoiceView
  | LastCardView
  | BlackjackView
  | SequenceView
  | WordView;
