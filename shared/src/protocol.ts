// Contrato entre servidor, painel e jogadores. Só tipos e constantes: os clientes não carregam o validador.

export const LIMITS = {
  playersPerRoom: 12,
  /** Acima disso, o painel usa listas mais compactas. */
  crowd: 8,
  /** Quem chega com a sala cheia. */
  audiencePerRoom: 20,
  screensPerRoom: 4,
  rooms: 50,
  /** Na rede da operadora, muita gente sai pelo mesmo endereço. */
  roomsPerIp: 6,
  connections: 300,
  connectionsPerIp: 60,
  messagesPerSecond: 10,
  messageBytes: 4096,
  nameLength: 14,
  clueLength: 24,
  lieLength: 30,
  quipLength: 50,
  questionLength: 70,
  answerLength: 26,
  stopLength: 20,
  strokeNumbers: 160,
  chatLength: 120,
  /** Mensagens que a sala guarda para quem chega depois. */
  chatHistory: 40,
  /** Quem só assiste à partida pelo aparelho. */
  watchersPerRoom: 32,
  /** Das salas todas, quantas podem aparecer na lista: as de amigos sempre têm onde abrir. */
  listedRooms: 30,
  listedRoomsPerIp: 2,
  passwordMin: 4,
  passwordMax: 20,
} as const;

/** Quem encontra a sala. `code`: só com o código. As outras aparecem na lista, e `password` pede a senha. */
export const ROOM_ACCESS = ['code', 'public', 'password'] as const;
export type RoomAccess = (typeof ROOM_ACCESS)[number];

/** Uma sala na lista de `/api/rooms`. */
export interface RoomListing {
  readonly code: string;
  readonly access: Exclude<RoomAccess, 'code'>;
  readonly language: Language;
  readonly host: { readonly name: string; readonly tag: string | null; readonly avatar: Avatar };
  readonly players: number;
  readonly max: number;
  /** O jogo da partida em andamento. Nulo no salão. */
  readonly game: GameId | null;
}

/** Ranking do mês ou de todos os tempos. */
/** O ranking recomeça todo dia 1º. O do mês anterior continua à vista. */
export const RANKING_PERIODS = ['month', 'last', 'all'] as const;
export type RankingPeriod = (typeof RANKING_PERIODS)[number];

/** Os pontos do ranking não são os do jogo: valem quantas pessoas ficaram para trás. */
export const RANKING = {
  /** Por terminar uma partida com pontos. */
  played: 2,
  /** Por pessoa que ficou atrás. */
  beaten: 3,
  /** Por vencer, ou por conseguir juntos em um jogo cooperativo. */
  won: 5,
  /** Teto por dia: ninguém sobe jogando sozinho com dois aparelhos. */
  perDay: 200,
  /** Partida mais curta que isso não conta. */
  minMs: 20_000,
} as const;

export interface RankingEntry {
  readonly position: number;
  readonly name: string;
  readonly tag: string;
  readonly avatar: Avatar;
  readonly points: number;
  readonly wins: number;
  readonly matches: number;
}

/** O perfil do aparelho. Uma posição nula: ainda sem pontos no período. */
export interface OwnProfile {
  readonly name: string;
  readonly tag: string;
  readonly avatar: Avatar;
  readonly ranking: Readonly<Record<RankingPeriod, RankingEntry | null>>;
  readonly favorites: readonly GameId[];
}

/** Vaga guardada para quem caiu ou bloqueou o aparelho. */
export const SEAT_MS = 120_000;

/** Idiomas da sala. */
export const LANGUAGES = ['pt', 'en', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];
/** O mesmo conteúdo em todos os idiomas: faltando um, não compila. */
export type Localized<T> = Readonly<Record<Language, T>>;

/** Sem I, O, 0 e 1, que se confundem na tela. */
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
/** `bot` é só dos robôs: ninguém pode escolher. */
export type Face = Avatar | 'bot';

export const GAME_IDS = [
  'guess',
  'impostor',
  'reflex',
  'lastcard',
  'blackjack',
  'quiz',
  'word',
  'sequence',
  'math',
  'colors',
  'likely',
  'truth',
  'odd',
  'rather',
  'bluff',
  'memory',
  'taps',
  'bomb',
  'draw',
  'friends',
  'boss',
  'defuse',
  'tune',
  'tug',
  'escape',
  'house',
  'maze',
  'silent',
  'four',
  'ultimate',
  'conquest',
  'duel',
  'rps',
  'spies',
  'ship',
  'domino',
  'race',
  'sumo',
  'fleet',
  'tycoon',
  'auction',
  'detective',
  'treasure',
  'stop',
  'quips',
  'groups',
  'queens',
  'taboo',
  'mimic',
  'whoami',
  'suns',
  'sudoku',
  'slide',
  'pipes',
  'flasks',
  'code',
  'path',
  'telephone',
  'tales',
  'shirts',
  'cave',
  'bridge',
  'chairs',
  'statue',
  'cups',
  'slap',
  'snakes',
  'greed',
  'letters',
  'unique',
  'mines',
  'dots',
  'chess',
  'checkers',
  'reversi',
  'truco',
  'poker',
  'golf',
  'president',
  'yacht',
  'liar',
  'sticks',
  'ludo',
  'mancala',
  'penalty',
  'donkey',
  'bingo',
  'hangman',
  'mill',
  'darts',
  'bowling',
  'pegs',
  'briscola',
  'hearts',
  'bids',
  'sevenhalf',
  'trumps',
  'escopa',
  'cheat',
  'oldmaid',
  'rummy',
] as const;
export type GameId = (typeof GAME_IDS)[number];

/** Ajustes de cada jogo que o dono pode mudar. `seconds` é o tempo por jogada; `discussion`, o da conversa. */
export const RULE_KEYS = ['seconds', 'discussion', 'rounds'] as const;
export type RuleKey = (typeof RULE_KEYS)[number];
/** Padrão, mínimo, máximo e passo. */
export type RuleRange = readonly [number, number, number, number];

export interface GameInfo {
  readonly id: GameId;
  readonly minPlayers: number;
  /** Depende de conversa, criatividade ou opinião: os robôs só assistem e não contam no mínimo. */
  readonly humansOnly?: true;
  readonly rules: { readonly [Key in RuleKey]?: RuleRange };
}

/** Na ordem do catálogo. Nome e descrição ficam nos textos do cliente (`i18n`). */
export const GAMES: readonly GameInfo[] = [
  /** Todos contra o robô gigante. `rounds`: quantos chefões; `seconds`: tempo entre os ataques. */
  { id: 'boss', minPlayers: 1, rules: { seconds: [20, 10, 60, 5], rounds: [3, 1, 5, 1] } },
  { id: 'guess', minPlayers: 1, rules: { seconds: [30, 10, 90, 5], rounds: [5, 3, 15, 1] } },
  { id: 'quiz', minPlayers: 1, rules: { seconds: [20, 5, 60, 5], rounds: [8, 3, 20, 1] } },
  { id: 'truth', minPlayers: 1, rules: { seconds: [12, 4, 60, 2], rounds: [10, 3, 20, 1] } },
  { id: 'taps', minPlayers: 1, rules: { seconds: [10, 5, 30, 5], rounds: [3, 1, 10, 1] } },
  { id: 'memory', minPlayers: 1, rules: { seconds: [20, 8, 60, 2] } },
  { id: 'lastcard', minPlayers: 1, rules: { seconds: [30, 10, 90, 5] } },
  { id: 'blackjack', minPlayers: 1, rules: { seconds: [30, 10, 90, 5], rounds: [5, 1, 15, 1] } },
  { id: 'word', minPlayers: 1, rules: { seconds: [180, 60, 600, 30], rounds: [2, 1, 6, 1] } },
  { id: 'odd', minPlayers: 1, rules: { seconds: [12, 4, 60, 2], rounds: [10, 3, 20, 1] } },
  /** `seconds`: tempo para achar os quatro grupos. */
  { id: 'groups', minPlayers: 1, rules: { seconds: [180, 60, 420, 30], rounds: [2, 1, 5, 1] } },
  /** `seconds`: tempo de cada tabuleiro. */
  { id: 'queens', minPlayers: 1, rules: { seconds: [150, 60, 420, 30], rounds: [3, 1, 6, 1] } },
  { id: 'suns', minPlayers: 1, rules: { seconds: [180, 60, 420, 30], rounds: [3, 1, 6, 1] } },
  { id: 'sudoku', minPlayers: 1, rules: { seconds: [240, 90, 600, 30], rounds: [2, 1, 6, 1] } },
  { id: 'slide', minPlayers: 1, rules: { seconds: [150, 60, 600, 30], rounds: [2, 1, 6, 1] } },
  { id: 'pipes', minPlayers: 1, rules: { seconds: [120, 60, 420, 30], rounds: [3, 1, 6, 1] } },
  { id: 'flasks', minPlayers: 1, rules: { seconds: [150, 60, 600, 30], rounds: [3, 1, 6, 1] } },
  /** `seconds`: tempo para as oito tentativas. */
  { id: 'code', minPlayers: 1, rules: { seconds: [180, 60, 600, 30], rounds: [2, 1, 6, 1] } },
  { id: 'path', minPlayers: 1, rules: { seconds: [120, 60, 420, 30], rounds: [3, 1, 6, 1] } },
  { id: 'reflex', minPlayers: 1, rules: { rounds: [5, 3, 15, 1] } },
  { id: 'sequence', minPlayers: 1, rules: { rounds: [12, 5, 20, 1] } },
  { id: 'math', minPlayers: 1, rules: { seconds: [12, 4, 60, 2], rounds: [10, 3, 20, 1] } },
  { id: 'colors', minPlayers: 1, rules: { seconds: [7, 3, 30, 1], rounds: [10, 3, 20, 1] } },
  { id: 'bomb', minPlayers: 2, rules: { rounds: [5, 2, 15, 1] } },
  { id: 'house', minPlayers: 2, rules: { seconds: [20, 10, 60, 5], rounds: [5, 3, 15, 1] } },
  /** `seconds`: o tempo para abrir todos os cadeados. */
  {
    id: 'escape',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [300, 180, 600, 60], rounds: [1, 1, 3, 1] },
  },
  /** `seconds`: tempo de cada labirinto. */
  {
    id: 'maze',
    minPlayers: 1,
    humansOnly: true,
    rules: { seconds: [90, 40, 240, 10], rounds: [3, 1, 5, 1] },
  },
  /** `rounds`: na primeira cada um tem um número, na segunda dois, e assim por diante. */
  {
    id: 'silent',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [120, 40, 300, 20], rounds: [4, 2, 6, 1] },
  },
  /** `seconds`: tempo para responder a uma ordem. `rounds`: quantos setores. */
  {
    id: 'ship',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [16, 8, 40, 2], rounds: [4, 2, 8, 1] },
  },
  /** `seconds`: tempo de cada escolha. `rounds`: quantas voltas do dado. */
  {
    id: 'tycoon',
    minPlayers: 2,
    rules: { seconds: [12, 6, 40, 2], rounds: [10, 5, 20, 1] },
  },
  /** `seconds`: tempo para dar o lance. `rounds`: quantos lotes. */
  { id: 'auction', minPlayers: 2, rules: { seconds: [20, 10, 60, 5], rounds: [6, 3, 12, 1] } },
  /** `seconds`: tempo para escolher a sala. `rounds`: quantos casos. */
  {
    id: 'detective',
    minPlayers: 2,
    rules: { seconds: [25, 10, 90, 5], rounds: [1, 1, 3, 1] },
  },
  /** `seconds`: tempo de cada ilha. `rounds`: quantas ilhas. */
  {
    id: 'treasure',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [120, 60, 300, 10], rounds: [3, 1, 6, 1] },
  },
  /** `seconds`: tempo para escolher quanto andar. */
  {
    id: 'race',
    minPlayers: 2,
    rules: { seconds: [12, 6, 40, 2], rounds: [1, 1, 3, 1] },
  },
  /** `seconds`: tempo para programar os passos. */
  {
    id: 'sumo',
    minPlayers: 2,
    rules: { seconds: [15, 8, 60, 1], rounds: [2, 1, 5, 1] },
  },
  /** `seconds`: tempo de cada peça. */
  {
    id: 'domino',
    minPlayers: 2,
    rules: { seconds: [25, 10, 90, 5], rounds: [2, 1, 5, 1] },
  },
  /** `seconds`: tempo para mirar. */
  { id: 'fleet', minPlayers: 2, rules: { seconds: [15, 8, 60, 1], rounds: [1, 1, 3, 1] } },
  /** `seconds`: tempo para decidir. `rounds`: quantas expedições. */
  { id: 'cave', minPlayers: 2, rules: { seconds: [12, 6, 30, 2], rounds: [3, 1, 5, 1] } },
  /** `seconds`: tempo de cada pulo. `rounds`: quantas pontes. */
  { id: 'bridge', minPlayers: 2, rules: { seconds: [10, 5, 20, 1], rounds: [2, 1, 4, 1] } },
  /** `seconds`: tempo para escolher o número. */
  /** `seconds`: tempo para sentar. */
  { id: 'chairs', minPlayers: 2, rules: { seconds: [6, 4, 12, 1], rounds: [2, 1, 4, 1] } },
  /** `seconds`: duração máxima de cada corrida. */
  { id: 'statue', minPlayers: 2, rules: { seconds: [60, 30, 120, 10], rounds: [2, 1, 5, 1] } },
  { id: 'cups', minPlayers: 1, rules: { seconds: [8, 4, 20, 2], rounds: [6, 3, 12, 1] } },
  /** `rounds`: quantas vezes a carta bate com a contagem. */
  { id: 'slap', minPlayers: 2, rules: { rounds: [8, 4, 20, 2] } },
  { id: 'snakes', minPlayers: 2, rules: { rounds: [3, 1, 7, 1] } },
  { id: 'greed', minPlayers: 1, rules: { seconds: [40, 15, 90, 5], rounds: [6, 3, 12, 1] } },
  /** `seconds`: tempo de cada palavra. */
  {
    id: 'letters',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [15, 8, 40, 1], rounds: [2, 1, 5, 1] },
  },
  { id: 'unique', minPlayers: 3, rules: { seconds: [12, 5, 30, 1], rounds: [8, 3, 15, 1] } },
  /** `seconds`: tempo para escolher. `rounds`: quantos campeonatos. */
  { id: 'rps', minPlayers: 2, rules: { seconds: [8, 5, 20, 1], rounds: [2, 1, 5, 1] } },
  /** `seconds`: tempo de cada jogada. */
  { id: 'four', minPlayers: 2, rules: { seconds: [20, 8, 60, 2], rounds: [2, 1, 6, 1] } },
  /** `seconds`: tempo de cada tacada. `rounds`: quantos buracos. */
  { id: 'golf', minPlayers: 1, rules: { seconds: [20, 8, 60, 2], rounds: [3, 1, 9, 1] } },
  /** `seconds`: tempo de cada decisão. `rounds`: quantas partidas até 12. */
  { id: 'truco', minPlayers: 2, rules: { seconds: [25, 10, 60, 5], rounds: [1, 1, 3, 1] } },
  /** `seconds`: tempo para passar uma carta. */
  { id: 'donkey', minPlayers: 3, rules: { seconds: [8, 4, 30, 1], rounds: [5, 2, 12, 1] } },
  /** `seconds`: tempo entre as bolas. */
  { id: 'bingo', minPlayers: 2, rules: { seconds: [4, 2, 12, 1], rounds: [2, 1, 6, 1] } },
  { id: 'hangman', minPlayers: 1, rules: { seconds: [60, 20, 180, 10], rounds: [4, 1, 12, 1] } },
  { id: 'mill', minPlayers: 2, rules: { seconds: [20, 8, 90, 2], rounds: [1, 1, 4, 1] } },
  /** `seconds`: tempo para os três dardos. */
  { id: 'darts', minPlayers: 1, rules: { seconds: [30, 15, 90, 5], rounds: [3, 1, 8, 1] } },
  /** `seconds`: tempo para as duas bolas. */
  { id: 'bowling', minPlayers: 1, rules: { seconds: [25, 12, 60, 1], rounds: [5, 1, 10, 1] } },
  /** `seconds`: tempo para o tabuleiro inteiro. */
  { id: 'pegs', minPlayers: 1, rules: { seconds: [90, 30, 300, 15], rounds: [3, 1, 6, 1] } },
  { id: 'briscola', minPlayers: 2, rules: { seconds: [15, 6, 60, 1], rounds: [1, 1, 4, 1] } },
  /** `rounds`: quantas vezes as cartas são dadas. */
  { id: 'hearts', minPlayers: 3, rules: { seconds: [15, 6, 60, 1], rounds: [2, 1, 6, 1] } },
  { id: 'bids', minPlayers: 2, rules: { seconds: [15, 6, 60, 1], rounds: [4, 1, 8, 1] } },
  { id: 'sevenhalf', minPlayers: 2, rules: { seconds: [25, 10, 60, 5], rounds: [5, 1, 15, 1] } },
  /** `rounds`: quantas vezes as cartas são dadas. */
  { id: 'trumps', minPlayers: 2, rules: { seconds: [20, 8, 60, 2], rounds: [2, 1, 6, 1] } },
  { id: 'escopa', minPlayers: 2, rules: { seconds: [20, 8, 60, 2], rounds: [1, 1, 4, 1] } },
  { id: 'cheat', minPlayers: 3, rules: { seconds: [20, 8, 60, 2], rounds: [1, 1, 4, 1] } },
  { id: 'oldmaid', minPlayers: 3, rules: { seconds: [12, 5, 40, 1], rounds: [2, 1, 6, 1] } },
  /** `seconds`: tempo para comprar e, de novo, para descartar. */
  { id: 'rummy', minPlayers: 2, rules: { seconds: [20, 8, 60, 2], rounds: [1, 1, 4, 1] } },
  /** `seconds`: tempo para jogar o dado e para escolher a peça. */
  { id: 'ludo', minPlayers: 2, rules: { seconds: [15, 6, 45, 1] } },
  { id: 'penalty', minPlayers: 2, rules: { seconds: [15, 6, 45, 1], rounds: [5, 1, 12, 1] } },
  { id: 'mancala', minPlayers: 2, rules: { seconds: [20, 8, 90, 2], rounds: [1, 1, 4, 1] } },
  /** `rounds`: quantas vezes as cartas são dadas. */
  { id: 'president', minPlayers: 3, rules: { seconds: [20, 8, 60, 2], rounds: [3, 1, 8, 1] } },
  /** `seconds`: tempo de cada vez, com as três jogadas de dados. `rounds`: quantas vezes. */
  { id: 'yacht', minPlayers: 1, rules: { seconds: [45, 20, 120, 5], rounds: [6, 3, 10, 1] } },
  { id: 'liar', minPlayers: 2, rules: { seconds: [25, 10, 60, 5], rounds: [5, 2, 12, 1] } },
  { id: 'sticks', minPlayers: 2, rules: { seconds: [15, 8, 45, 1], rounds: [5, 2, 12, 1] } },
  /** `rounds`: quantas mãos. */
  { id: 'poker', minPlayers: 2, rules: { seconds: [25, 10, 90, 5], rounds: [6, 2, 15, 1] } },
  /** `seconds`: tempo de cada lance. `rounds`: quantos adversários. */
  { id: 'mines', minPlayers: 1, rules: { seconds: [20, 8, 60, 4] } },
  { id: 'dots', minPlayers: 2, rules: { seconds: [20, 8, 60, 4] } },
  { id: 'chess', minPlayers: 2, rules: { seconds: [30, 10, 120, 5], rounds: [1, 1, 4, 1] } },
  { id: 'checkers', minPlayers: 2, rules: { seconds: [20, 8, 90, 2], rounds: [1, 1, 4, 1] } },
  { id: 'reversi', minPlayers: 2, rules: { seconds: [15, 6, 60, 1], rounds: [1, 1, 4, 1] } },
  { id: 'ultimate', minPlayers: 2, rules: { seconds: [20, 8, 60, 2], rounds: [1, 1, 4, 1] } },
  { id: 'conquest', minPlayers: 2, rules: { seconds: [90, 40, 240, 10], rounds: [2, 1, 5, 1] } },
  { id: 'tug', minPlayers: 2, rules: { seconds: [45, 20, 120, 5], rounds: [3, 1, 7, 2] } },
  /** `rounds`: quantos duelos. */
  { id: 'duel', minPlayers: 3, rules: { seconds: [30, 15, 90, 5], rounds: [6, 3, 15, 1] } },
  /** `rounds`: quantas vezes, somando os dois times, alguém explica. */
  {
    id: 'taboo',
    minPlayers: 4,
    humansOnly: true,
    rules: { seconds: [60, 30, 120, 10], rounds: [4, 2, 12, 2] },
  },
  /** `rounds`: quantas vezes, somando os dois times, alguém explica. */
  {
    id: 'mimic',
    minPlayers: 4,
    humansOnly: true,
    rules: { seconds: [60, 30, 120, 10], rounds: [4, 2, 12, 2] },
  },
  /** `rounds`: quantas vezes, somando os dois times, alguém explica. */
  {
    id: 'whoami',
    minPlayers: 4,
    humansOnly: true,
    rules: { seconds: [60, 30, 120, 10], rounds: [4, 2, 12, 2] },
  },
  /** `seconds`: tempo de cada desenho ou descrição. `rounds`: por quantas mãos cada álbum passa. */
  {
    id: 'telephone',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [75, 30, 180, 15], rounds: [5, 3, 8, 1] },
  },
  /** `seconds`: tempo da dica e de cada palpite. */
  {
    id: 'spies',
    minPlayers: 4,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [2, 1, 4, 1] },
  },
  /** `rounds`: quantas vezes cada um desenha. */
  {
    id: 'draw',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [1, 1, 3, 1] },
  },
  /** `seconds`: tempo de cada bomba. */
  {
    id: 'defuse',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [90, 40, 240, 10], rounds: [3, 1, 5, 1] },
  },
  {
    id: 'tune',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [4, 2, 8, 1] },
  },
  { id: 'friends', minPlayers: 3, humansOnly: true, rules: { seconds: [20, 10, 60, 5] } },
  /** `seconds`: tempo de cada desenho. `rounds`: quantos desenhos cada pessoa faz. */
  {
    id: 'shirts',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [75, 30, 180, 15], rounds: [2, 1, 4, 1] },
  },
  /** `seconds`: tempo de cada etapa: contar, escolher a carta e votar. `rounds`: quantas histórias. */
  {
    id: 'tales',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [4, 2, 12, 1] },
  },
  /** `seconds`: tempo para escrever e, de novo, para votar. */
  {
    id: 'quips',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [4, 2, 10, 1] },
  },
  /** `seconds`: tempo para escrever, se ninguém gritar "Stop!". */
  {
    id: 'stop',
    minPlayers: 2,
    humansOnly: true,
    rules: { seconds: [90, 40, 240, 10], rounds: [3, 1, 6, 1] },
  },
  {
    id: 'bluff',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [60, 20, 180, 10], rounds: [4, 2, 10, 1] },
  },
  {
    id: 'impostor',
    minPlayers: 3,
    humansOnly: true,
    rules: { seconds: [35, 10, 120, 5], discussion: [60, 20, 300, 20], rounds: [1, 1, 2, 1] },
  },
  { id: 'likely', minPlayers: 3, rules: { seconds: [25, 10, 90, 5], rounds: [6, 3, 15, 1] } },
  { id: 'rather', minPlayers: 3, rules: { seconds: [20, 8, 60, 2], rounds: [6, 3, 15, 1] } },
];

/** Categorias, na ordem do filtro. `pve`: contra o jogo ou os robôs. `versus`: cada um por si, valendo vitória. */
export const GAME_TAGS = [
  'party',
  'casual',
  'coop',
  'pve',
  'versus',
  'teams',
  'board',
  'quiz',
  'speed',
] as const;
export type GameTag = (typeof GAME_TAGS)[number];

/** A primeira é a principal, que organiza o site. */
export const TAGS_OF: Readonly<Record<GameId, readonly [GameTag, ...GameTag[]]>> = {
  stop: ['party', 'casual'],
  shirts: ['party', 'casual'],
  tales: ['party', 'casual'],
  quips: ['party', 'casual'],
  groups: ['quiz'],
  queens: ['quiz', 'versus'],
  mimic: ['teams', 'casual'],
  whoami: ['teams', 'casual'],
  suns: ['quiz', 'versus'],
  sudoku: ['quiz', 'versus'],
  slide: ['quiz', 'versus', 'speed'],
  pipes: ['quiz', 'versus'],
  flasks: ['quiz', 'versus', 'casual'],
  code: ['quiz', 'versus'],
  path: ['quiz', 'versus'],
  telephone: ['party', 'casual'],
  taboo: ['teams'],
  boss: ['coop', 'pve'],
  guess: ['quiz', 'casual'],
  quiz: ['quiz', 'versus'],
  truth: ['quiz', 'casual'],
  taps: ['speed', 'versus', 'casual'],
  memory: ['board', 'versus', 'casual'],
  lastcard: ['board', 'versus'],
  blackjack: ['board', 'pve'],
  word: ['quiz', 'casual'],
  odd: ['quiz', 'casual', 'speed'],
  reflex: ['speed', 'versus'],
  sequence: ['speed'],
  math: ['quiz', 'versus', 'speed'],
  colors: ['speed', 'casual'],
  bomb: ['quiz', 'speed'],
  house: ['quiz'],
  escape: ['coop', 'pve'],
  maze: ['coop'],
  silent: ['coop', 'pve'],
  ship: ['coop', 'pve'],
  tycoon: ['board', 'versus'],
  auction: ['board', 'versus'],
  detective: ['board', 'versus'],
  treasure: ['coop', 'pve', 'board'],
  race: ['board', 'versus'],
  sumo: ['board', 'versus'],
  domino: ['board', 'versus'],
  fleet: ['teams', 'versus', 'board'],
  rps: ['speed', 'versus', 'casual'],
  cave: ['party', 'versus', 'casual'],
  bridge: ['party', 'versus'],
  chairs: ['party', 'speed', 'versus'],
  statue: ['party', 'speed', 'versus'],
  cups: ['party', 'versus', 'casual'],
  slap: ['speed', 'party', 'versus'],
  snakes: ['speed', 'versus', 'party'],
  greed: ['party', 'versus', 'casual'],
  letters: ['quiz', 'speed', 'party'],
  unique: ['party', 'versus', 'casual'],
  golf: ['board', 'versus', 'casual'],
  truco: ['board', 'teams', 'versus'],
  poker: ['board', 'versus'],
  ludo: ['board', 'versus', 'casual'],
  mancala: ['board', 'versus'],
  donkey: ['party', 'speed', 'casual'],
  bingo: ['party', 'casual'],
  hangman: ['quiz', 'casual'],
  mill: ['board', 'versus'],
  darts: ['party', 'versus', 'casual'],
  bowling: ['party', 'versus', 'casual'],
  pegs: ['board', 'casual'],
  briscola: ['board', 'versus'],
  hearts: ['board', 'versus'],
  bids: ['board', 'versus'],
  sevenhalf: ['party', 'versus', 'casual'],
  trumps: ['party', 'versus', 'casual'],
  escopa: ['board', 'versus'],
  cheat: ['party', 'versus', 'casual'],
  oldmaid: ['party', 'casual'],
  rummy: ['board', 'versus'],
  penalty: ['party', 'versus', 'casual'],
  president: ['board', 'versus'],
  yacht: ['board', 'versus', 'casual'],
  liar: ['party', 'versus', 'board'],
  sticks: ['party', 'versus', 'casual'],
  mines: ['board', 'versus', 'casual'],
  dots: ['board', 'versus', 'casual'],
  chess: ['board', 'versus'],
  checkers: ['board', 'versus'],
  reversi: ['board', 'versus'],
  four: ['board', 'versus'],
  ultimate: ['board', 'versus'],
  conquest: ['teams', 'versus', 'board'],
  tug: ['teams', 'versus', 'speed'],
  duel: ['speed', 'versus'],
  spies: ['teams', 'versus', 'board'],
  draw: ['party', 'casual'],
  defuse: ['coop', 'pve'],
  tune: ['party', 'casual'],
  friends: ['party', 'casual'],
  bluff: ['party', 'casual'],
  impostor: ['party'],
  likely: ['party', 'casual'],
  rather: ['party', 'casual'],
};

/** Escolhas especiais da votação: `random` sorteia um jogo; `tournament`, uma sequência deles. */
export const SPECIAL_VOTES = ['random', 'tournament'] as const;
export type SpecialVote = (typeof SPECIAL_VOTES)[number];
export type Vote = GameId | SpecialVote;

/** Tudo em que dá para votar, na ordem em que aparece. */
export const CHOICES: readonly {
  readonly id: Vote;
  readonly minPlayers: number;
  readonly humansOnly?: true;
}[] = [{ id: 'random', minPlayers: 1 }, { id: 'tournament', minPlayers: 2 }, ...GAMES];

/** Quantos dos conectados contam para um jogo: os de conversa só aceitam pessoas. */
export function countPlayers(
  { humansOnly }: { readonly humansOnly?: true },
  players: readonly PlayerView[],
): number {
  return players.filter((player) => player.connected && !(humansOnly && player.robot !== null))
    .length;
}

export const TOURNAMENT = {
  /** Quantos jogos o dono pode escolher. */
  sizes: [3, 5, 7],
  standardSize: 5,
  /** Cada jogo vale pela posição, para um que dá muitos pontos não decidir tudo. O último vale o dobro. */
  firstPlace: 1_000,
} as const;

/** Reações que passam pelo painel. Cada uma é um SVG em `frontend/projects/client/reactions`. */
export const REACTIONS = ['laugh', 'love', 'wow', 'cry', 'fire', 'like', 'dislike'] as const;
export type Reaction = (typeof REACTIONS)[number];
/** Intervalo mínimo entre as mensagens de uma pessoa. */
export const CHAT_GAP_MS = 500;
/** Intervalo mínimo entre as reações de um jogador. */
export const REACTION_GAP_MS = 400;

/** Os dois times. Cores e nomes ficam no cliente. */
export const TEAMS = [0, 1] as const;
export type Team = (typeof TEAMS)[number];

/** Força dos robôs que completam a sala: fácil, médio e difícil. */
export const ROBOT_LEVELS = [0, 1, 2] as const;
export type RobotLevel = (typeof ROBOT_LEVELS)[number];

/** Ajustes da sala. `teams`: dois times, com a média dos pontos. `guide`: explica cada jogo antes de começar. `music` e `sounds`: música e efeitos no painel. `background`: o fundo do painel se move. `resetScores`: placar novo quando alguém entra ou sai. `chat`: conversa por texto. */
export const OPTION_KEYS = [
  'teams',
  'guide',
  'music',
  'sounds',
  'background',
  'speedBonus',
  'resetScores',
  'chat',
] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

/** Animações do painel. `auto`: o próprio painel desliga quando não dá conta. */
export const EFFECT_CHOICES = ['auto', 'full', 'light'] as const;
export type EffectChoice = (typeof EFFECT_CHOICES)[number];

/** Por que o painel desligou as animações sozinho: pouca memória, tela travando ou preferência do sistema. */
export const LIGHT_REASONS = ['memory', 'slow', 'calm'] as const;
export type LightReason = (typeof LIGHT_REASONS)[number];

/** Tintas do Cor Trocada, da Sequência e da Última Carta: o índice é o de `--muvuki-ink-N`. */
export const INKS: Localized<readonly [string, string, string, string]> = {
  pt: ['Vermelho', 'Azul', 'Verde', 'Amarelo'],
  en: ['Red', 'Blue', 'Green', 'Yellow'],
  es: ['Rojo', 'Azul', 'Verde', 'Amarillo'],
};

export interface SuitCard {
  /** 0 espadas, 1 copas, 2 paus, 3 ouros. */
  readonly suit: number;
  /** De 2 a 14: valete 11, dama 12, rei 13, ás 14. */
  readonly rank: number;
}

export interface ColorCard {
  readonly id: number;
  /** Índice da tinta. Nulo nos curingas. */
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
export const MEMORY_PAIRS = 12;

/** O papel do Rabisco. As coordenadas são inteiras, dentro destas medidas. */
export const PAPER = { width: 1_000, height: 700 } as const;
/** Tintas do Rabisco. A última é a cor do papel: serve de borracha. */
export const DRAW_COLORS = [
  '#1a1a1a',
  '#e5263c',
  '#2467e8',
  '#1f9d4c',
  '#ffb400',
  '#8a4b21',
  '#ffffff',
] as const;

export interface Stroke {
  /** Índice em `DRAW_COLORS`. */
  readonly color: number;
  readonly wide: boolean;
  /** x e y alternados. */
  readonly points: readonly number[];
}
/** Certezas do Verdade ou Mentira, da menor para a maior. Chutar só compensa na primeira. */
export const TRUTH_BETS = [
  { right: 50, wrong: 0 },
  { right: 100, wrong: -50 },
  { right: 200, wrong: -200 },
] as const;

/** O que já saiu de cada banco de perguntas, em um formato que só o servidor lê. */
export type SeenQuestions = Readonly<Record<string, string>>;

// ---------- Cliente para servidor ----------

export type GameAction =
  | { readonly type: 'guess'; readonly value: number }
  | { readonly type: 'seen' }
  /** O que o jogador montou no cadeado da Fuga. */
  | { readonly type: 'combo'; readonly round: number; readonly values: readonly number[] }
  /** `count`: de quantas palavras é a dica, só no Espiões. */
  | { readonly type: 'clue'; readonly text: string; readonly count?: number | undefined }
  | { readonly type: 'accuse'; readonly playerId: string }
  | { readonly type: 'word'; readonly word: string }
  /** `reactionMs` nulo: tocou antes da hora. O tempo é medido no aparelho, para a internet não decidir. */
  | { readonly type: 'tap'; readonly round: number; readonly reactionMs: number | null }
  /** `bet`: índice em `TRUTH_BETS`, só no Verdade ou Mentira. */
  | {
      readonly type: 'choose';
      readonly round: number;
      readonly option: number;
      readonly bet?: number | undefined;
    }
  /** `color`: a cor escolhida, só nos curingas. */
  | { readonly type: 'card.play'; readonly cardId: number; readonly color: number | null }
  | { readonly type: 'card.draw' }
  | { readonly type: 'card.pass' }
  | { readonly type: 'hit' }
  | { readonly type: 'stand' }
  | { readonly type: 'sequence'; readonly values: readonly number[] }
  /** Resposta falsa do Blefe ou a frase do Frase Premiada. */
  | { readonly type: 'lie'; readonly text: string }
  /** O desenho e a frase da mão que viram uma camiseta. */
  | { readonly type: 'shirt'; readonly drawing: number; readonly phrase: number }
  /** Uma carta da mão no Mil Histórias. `clue`: só de quem conta. */
  | {
      readonly type: 'tale';
      readonly round: number;
      readonly card: number;
      readonly clue?: string | undefined;
    }
  /** As cinco respostas do Stop, vazias ou não. Sem `stop`, é só o rascunho. */
  | {
      readonly type: 'answers';
      readonly round: number;
      readonly values: readonly string[];
      readonly stop: boolean;
    }
  /** Tacada do Minigolfe. `angle` em graus, com 0 para a direita e 90 para baixo. `power` de 0 a 1. */
  | {
      readonly type: 'putt';
      readonly round: number;
      readonly angle: number;
      readonly power: number;
    }
  /** Uma mira dupla. Dardos: o centro do alvo é 0, e a borda fica a 100. Boliche: o lado e a direção, de -100 a 100. */
  | { readonly type: 'dart'; readonly round: number; readonly x: number; readonly y: number }
  /** Casas dos quebra-cabeças ou palavras do Quatro Grupos. */
  | { readonly type: 'cells'; readonly round: number; readonly values: readonly number[] }
  | { readonly type: 'flip'; readonly card: number }
  /** Um pedaço do desenho. `isNew`: começa um traço; sem ele, continua o último. */
  | {
      readonly type: 'stroke';
      readonly round: number;
      readonly isNew: boolean;
      readonly stroke: Stroke;
    }
  | { readonly type: 'stroke.undo' }
  | { readonly type: 'stroke.clear' }
  /** Uma pergunta sobre quem escreve. */
  | {
      readonly type: 'about';
      readonly question: string;
      readonly right: string;
      readonly wrong: readonly [string, string];
    }
  /** Total de toques na rodada até agora. */
  | { readonly type: 'taps'; readonly round: number; readonly count: number };

export type ClientMessage =
  /** `language`: o último usado na tela. `seen`: o que ela guardou das festas anteriores. */
  | {
      readonly type: 'screen.create';
      readonly language?: Language | undefined;
      /** O que esta tela usou na última festa. */
      readonly effects?: EffectChoice | undefined;
      readonly seen?: SeenQuestions | undefined;
      readonly house?: readonly HouseQuestion[] | undefined;
    }
  /** Sala sem painel: quem cria já entra, como dono. */
  | {
      readonly type: 'room.create';
      readonly name: string;
      readonly avatar: Avatar;
      /** Segredo do aparelho: é o que prova que o perfil é dele. */
      readonly key?: string | undefined;
      readonly access?: RoomAccess | undefined;
      readonly password?: string | undefined;
      readonly language?: Language | undefined;
      readonly seen?: SeenQuestions | undefined;
      readonly house?: readonly HouseQuestion[] | undefined;
    }
  /** Vê a partida como o painel vê, sem contar como painel. */
  | {
      readonly type: 'screen.watch';
      readonly code: string;
      /** De quem já está na sala: dispensa a senha. */
      readonly token?: string | undefined;
      readonly password?: string | undefined;
    }
  | {
      readonly type: 'screen.join';
      readonly code: string;
      readonly token?: string | undefined;
      readonly password?: string | undefined;
    }
  | {
      readonly type: 'player.join';
      readonly code: string;
      readonly name: string;
      readonly avatar: Avatar;
      readonly key?: string | undefined;
      readonly password?: string | undefined;
    }
  | { readonly type: 'player.resume'; readonly code: string; readonly token: string }
  /** O painel conta se desligou as animações sozinho. */
  | { readonly type: 'screen.light'; readonly reason: LightReason | null }
  | { readonly type: 'player.leave' }
  /** Não espera a contagem da versão nova. Só vale sem partida em nenhuma sala. */
  | { readonly type: 'update.now' }
  | { readonly type: 'vote'; readonly choice: Vote }
  /** Guarda ou tira um jogo dos favoritos do perfil. */
  | { readonly type: 'favorite'; readonly gameId: GameId; readonly isFavorite: boolean }
  /**
   * `again`: no placar, o voto para jogar o mesmo jogo de novo. Sem ele, vale o anterior.
   * Na revelação de uma rodada, todos prontos pulam o resto da espera.
   */
  | { readonly type: 'ready'; readonly ready: boolean; readonly again?: boolean | undefined }
  | { readonly type: 'chat'; readonly text: string }
  | { readonly type: 'react'; readonly reaction: Reaction }
  /** Troca o próprio time, no salão. */
  | { readonly type: 'team'; readonly team: Team }
  /** Sai só da partida, ou volta para ela, sem deixar a sala. */
  | { readonly type: 'match.sit'; readonly isOut: boolean }
  /** Segue sem esperar ninguém. Também pula a revelação de uma rodada. */
  | { readonly type: 'host.start' }
  /** Sorteia de novo os jogos do torneio, com `size` jogos. */
  | { readonly type: 'host.lineup'; readonly size: number }
  | { readonly type: 'host.kick'; readonly playerId: string }
  | { readonly type: 'host.lobby' }
  /** Mostra os prêmios da festa. */
  | { readonly type: 'host.awards' }
  | { readonly type: 'host.addQuestion'; readonly question: HouseQuestion }
  | { readonly type: 'host.removeQuestion'; readonly index: number }
  /** Aposta da plateia em quem vai ganhar a partida. */
  | { readonly type: 'audience.pick'; readonly playerId: string }
  /** Alguém da plateia pega uma vaga livre, no salão. */
  | { readonly type: 'audience.seat' }
  /** Põe um robô em uma vaga livre, no salão. Sai como qualquer jogador, com `host.kick`. */
  | { readonly type: 'host.robot'; readonly level: RobotLevel }
  | { readonly type: 'host.language'; readonly language: Language }
  | {
      readonly type: 'host.access';
      readonly access: RoomAccess;
      readonly password?: string | undefined;
    }
  /** Repete o jogo que acabou. */
  | { readonly type: 'host.replay' }
  | { readonly type: 'host.option'; readonly key: OptionKey; readonly value: boolean }
  | {
      readonly type: 'host.rule';
      readonly gameId: GameId;
      readonly key: RuleKey;
      readonly value: number;
    }
  | { readonly type: 'host.effects'; readonly choice: EffectChoice }
  | { readonly type: 'host.defaults' }
  | { readonly type: 'host.clearScores' }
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
  | 'list_full'
  | 'password_needed'
  | 'wrong_password'
  | 'too_many_tries'
  | 'banned'
  | 'rude_name'
  | 'clue_reveals_word'
  | 'lie_is_truth'
  | 'answers_repeat'
  | 'unknown_word';

export type CloseReason = 'kicked' | 'left' | 'room_expired' | 'replaced' | 'server_restart';

/** Guarda o nome porque quem escreveu pode já ter saído. */
export interface ChatMessage {
  readonly id: number;
  readonly playerId: string;
  readonly name: string;
  readonly text: string;
}

export type ServerMessage =
  | {
      readonly type: 'welcome';
      readonly code: string;
      readonly token: string;
      /** Versão das páginas que o servidor entrega. Quem está em outra recarrega. */
      readonly version?: string;
    }
  | { readonly type: 'state'; readonly room: RoomView }
  /** Só para as telas, ou para os aparelhos de uma sala sem elas: o pedaço novo do desenho. */
  | {
      readonly type: 'stroke';
      readonly round: number;
      readonly isNew: boolean;
      readonly stroke: Stroke;
    }
  /** Só para as telas, ou para os aparelhos de uma sala sem elas. Não muda o estado da sala. */
  | { readonly type: 'reaction'; readonly playerId: string; readonly reaction: Reaction }
  /** Os favoritos de quem recebe, ao entrar ou voltar e a cada mudança. Só para quem tem perfil. */
  | { readonly type: 'favorites'; readonly gameIds: readonly GameId[] }
  /** As últimas mensagens, ao entrar ou voltar. */
  | { readonly type: 'chats'; readonly messages: readonly ChatMessage[] }
  | { readonly type: 'chat'; readonly message: ChatMessage }
  /** Só para as telas, ou para o dono sem elas, e fora da partida: entregaria o que ela sorteou. */
  | { readonly type: 'seen'; readonly seen: SeenQuestions }
  /** Só para as telas, ou para o dono sem elas, que guardam as perguntas da casa. */
  | { readonly type: 'house'; readonly questions: readonly HouseQuestion[] }
  | { readonly type: 'error'; readonly code: ErrorCode }
  | { readonly type: 'closed'; readonly reason: CloseReason };

export interface PlayerView {
  readonly id: string;
  readonly name: string;
  /** O que diferencia dois perfis com o mesmo apelido. Nulo em robôs e em quem entrou sem perfil. */
  readonly tag: string | null;
  readonly avatar: Face;
  /** De 1 a 8, igual a `--muvuki-player-N`. */
  readonly color: number;
  readonly connected: boolean;
  /** Saiu desta partida e continua na sala: o jogo segue sem esperar por ele. */
  readonly sitsOut: boolean;
  /** Tempo até perder a vaga. Nulo com o jogador conectado. */
  readonly leavesInMs: number | null;
  readonly ready: boolean;
  /** No placar: está pronto e quer o mesmo jogo de novo. */
  readonly again: boolean;
  readonly host: boolean;
  readonly score: number;
  readonly vote: Vote | null;
  /** Nulo com os times desligados. */
  readonly team: Team | null;
  /** Nulo em pessoas. */
  readonly robot: RobotLevel | null;
}

/** Quem saiu da sala no meio da festa: os placares ainda mostram o nome. */
export type FormerPlayer = Pick<PlayerView, 'id' | 'name' | 'avatar' | 'color'>;

/** Quem assiste pelo aparelho: reage e aposta em quem ganha. */
export interface AudienceView {
  readonly id: string;
  readonly name: string;
  readonly tag: string | null;
  readonly avatar: Avatar;
  readonly connected: boolean;
  /** Apostas certas na festa. */
  readonly score: number;
  readonly hasPicked: boolean;
}

/** Cada jogador leva um. `spirit`: para quem não se destacou em nada. */
export const AWARD_KINDS = [
  'champion',
  'fastest',
  'genius',
  'liar',
  'detective',
  'sharp',
  'lucky',
  'artist',
  'nerves',
  'shield',
  'cat',
  'elephant',
  'fingers',
  'strength',
  'hasty',
  'unlucky',
  'spirit',
] as const;
export type AwardKind = (typeof AWARD_KINDS)[number];

export interface Award {
  readonly kind: AwardKind;
  readonly playerId: string;
}

export interface RoomView {
  readonly code: string;
  readonly access: RoomAccess;
  readonly language: Language;
  /** Falso nas salas sem painel: cada um vê no próprio aparelho o que ficaria no painel. */
  readonly hasScreen: boolean;
  /** Preenchido quando o painel desligou as animações sozinho. */
  readonly lightReason: LightReason | null;
  /** Há versão nova: a partida termina, nenhuma outra começa e a sala volta sozinha depois da troca. */
  readonly updating: boolean;
  /** Tempo até a troca acontecer sozinha; zero, já está acontecendo. Nulo enquanto alguma sala joga e sem versão nova. */
  readonly updateMs: number | null;
  /** `lineup`: os jogos sorteados do torneio. `guide`: como jogar, antes da partida. */
  /** `awards`: os prêmios da festa, quando o dono pede. */
  readonly phase: 'lobby' | 'lineup' | 'guide' | 'playing' | 'results' | 'awards';
  readonly audience: readonly AudienceView[];
  readonly houseCount: number;
  /** Com as respostas: só o dono recebe. */
  readonly house: readonly HouseQuestion[] | null;
  /** Tempo para a plateia apostar. Nulo com as apostas fechadas. */
  readonly betsMs: number | null;
  /** Em quem você apostou. Só a plateia recebe. */
  readonly yourPick: string | null;
  /** Quantos da plateia acertaram a última partida. */
  readonly audienceResult: { readonly right: number; readonly total: number } | null;
  readonly awards: readonly Award[] | null;
  /** Tempo até a partida começar sozinha. Nulo fora do guia e da lista do torneio. */
  readonly guideMs: number | null;
  readonly players: readonly PlayerView[];
  readonly former: readonly FormerPlayer[];
  /** Nulo no painel. */
  readonly you: string | null;
  /** A escolha que está ganhando a votação. Nula fora do salão. */
  readonly leadingVote: Vote | null;
  /** O jogo do guia, da partida ou do placar. Nulo no salão. */
  readonly selectedGame: GameId | null;
  /** Contagem para seguir sem esperar os últimos, com mais de 75% prontos. */
  readonly startsInMs: number | null;
  readonly tournament: TournamentView | null;
  readonly game: GameView | null;
  /** Desde o começo da primeira partida. Nulo antes dela. */
  readonly elapsedMs: number | null;
  readonly settings: RoomSettings;
  /** Partida em andamento. */
  readonly match: {
    readonly elapsedMs: number;
    readonly rounds: MatchRounds;
    readonly points: readonly PlayerPoints[];
  } | null;
  readonly results: {
    readonly gameId: GameId;
    readonly scores: readonly ScoreEntry[];
    readonly durationMs: number;
    readonly rounds: MatchRounds;
    readonly points: readonly PlayerPoints[];
    readonly highlights: readonly PlayerHighlights[];
    /** Saiu gente demais, e a partida terminou com os pontos feitos até ali. */
    readonly endedEarly: boolean;
  } | null;
  /** Partidas anteriores, da mais recente para a mais antiga. Vazio durante o jogo. */
  readonly history: readonly MatchRecord[];
  /** Placares de outras formações da sala. Vazio durante o jogo. */
  readonly savedBoards: readonly (readonly ScoreRecord[])[];
}

export interface TournamentView {
  readonly games: readonly GameId[];
  /** Posição do jogo atual em `games`. */
  readonly index: number;
  /** Soma dos jogos encerrados. */
  readonly scores: readonly ScoreEntry[];
  /** Pontos de cada jogador em cada jogo encerrado. */
  readonly rounds: MatchRounds;
  /** O que cada um fez no torneio inteiro. */
  readonly highlights: readonly PlayerHighlights[];
}

/** O que explica os pontos de um jogador, na ordem em que aparece. O texto fica no `i18n`. */
export const HIGHLIGHT_KINDS = [
  'place',
  'gamesWon',
  'right',
  'majority',
  'survived',
  'handsWon',
  'accuracy',
  'reaction',
  'longest',
  'pairs',
  'taps',
  'escaped',
  'caught',
  'guessedWord',
  'foundImpostor',
  'crewWin',
  'emptyHand',
  'cardsLeft',
  'fooled',
  'liked',
  'drawn',
  'known',
  'blocks',
  'defused',
  'pulls',
  'opened',
  'steps',
  'duels',
  'conquered',
  'repairs',
  'pushed',
  'dominoes',
  'bought',
  'tries',
  'closest',
  'averageTime',
  'naturals',
  'ties',
  'passed',
  'firsts',
  'falseStarts',
] as const;
export type HighlightKind = (typeof HIGHLIGHT_KINDS)[number];

export interface Highlight {
  readonly kind: HighlightKind;
  readonly value: number;
  /** Total possível, como em "8 de 10". */
  readonly of: number | null;
  /** Ninguém foi melhor nisto. */
  readonly best: boolean;
}

export interface PlayerHighlights {
  readonly playerId: string;
  readonly items: readonly Highlight[];
}

/** De onde vêm os pontos. O texto fica no `i18n`. */
export type PointReason =
  | 'right'
  | 'speed'
  | 'win'
  | 'draw'
  | 'rest'
  | 'mission'
  | 'cells'
  | 'hits'
  | 'taps'
  | 'pairs'
  | 'hand'
  | 'clues'
  | 'accuracy'
  | 'closest'
  | 'majority'
  | 'survived'
  | 'fooled'
  | 'votes'
  | 'drawn'
  | 'known'
  | 'crowd'
  | 'money'
  | 'place'
  | 'dice'
  | 'goal'
  | 'save'
  | 'bonus'
  | 'wrong';

/** A conta dos pontos de um jogador nas rodadas encerradas, da maior parte para a menor. */
export interface PlayerPoints {
  readonly playerId: string;
  readonly parts: readonly { readonly reason: PointReason; readonly points: number }[];
}

/** Pontos de cada jogador em cada rodada encerrada. */
export type MatchRounds = readonly (readonly ScoreEntry[])[];

export interface RoomSettings {
  readonly options: Readonly<Record<OptionKey, boolean>>;
  readonly effects: EffectChoice;
  /** Só o que o dono mudou; o resto vale o padrão de `GAMES`. */
  readonly rules: { readonly [Id in GameId]?: { readonly [Key in RuleKey]?: number } };
}

/** Guarda nome e avatar porque o jogador pode já ter saído. */
export interface ScoreRecord {
  readonly name: string;
  readonly avatar: Face;
  readonly color: number;
  readonly points: number;
}

export interface MatchRecord {
  readonly gameId: GameId;
  readonly durationMs: number;
  readonly scores: readonly ScoreRecord[];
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
  /** Falso no painel e para quem entrou com o jogo em andamento. */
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
  /** Só o próprio jogador recebe. No painel é sempre nulo. */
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
    /** Sem ter sido descoberto, acertou a palavra na própria dica. */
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

/** Pergunta escrita pelo dono. Fica guardada só no painel dele. */
export interface HouseQuestion {
  readonly question: string;
  readonly right: string;
  readonly wrong: readonly [string, string, string];
}

/** Perguntas da casa: quantas liberam o jogo e quantas cabem. */
export const HOUSE = { min: 3, max: 50 } as const;

export type ChoiceGameId =
  'quiz' | 'math' | 'colors' | 'likely' | 'truth' | 'odd' | 'rather' | 'friends' | 'house';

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
  /** De quem é a pergunta, no Quem Me Conhece: essa pessoa não responde. Nulo nos outros jogos. */
  readonly authorId: string | null;
  /** Tinta em que `prompt` é escrito. */
  readonly ink: number | null;
  readonly answered: readonly string[];
  readonly yourChoice: number | null;
  readonly result: {
    readonly correct: readonly number[];
    /** `bet`: índice em `TRUTH_BETS`. Nulo nos outros jogos e para quem não respondeu. */
    readonly entries: readonly (TimedEntry & {
      readonly choice: number | null;
      readonly bet: number | null;
      /** Quantas respostas certas seguidas. Zero nos jogos de opinião. */
      readonly streak: number;
    })[];
  } | null;
}

export interface CardMove {
  readonly playerId: string;
  /** Nula na compra: a carta comprada é segredo. */
  readonly card: ColorCard | null;
  /** Compradas por `victimId` ou, na compra, por quem jogou. */
  readonly cards: number;
  /** Quem perdeu a vez. */
  readonly victimId: string | null;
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
  /** As últimas jogadas, da mais recente para a mais antiga. */
  readonly moves: readonly CardMove[];
  /** Só o próprio jogador recebe. No painel é sempre vazia. */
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

export interface SevenHalfHand {
  readonly playerId: string;
  /** A primeira é nula para os outros até a rodada acabar ou a pessoa estourar. */
  readonly cards: readonly (SuitCard | null)[];
  readonly total: number | null;
  readonly status: BlackjackHand['status'];
  readonly points: number | null;
}
/** Sete e Meio: as ações são as do Vinte e Um. */
export interface SevenHalfView extends GameViewBase {
  readonly id: 'sevenhalf';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly hands: readonly SevenHalfHand[];
}

/**
 * Os bichos das cartas de comparar: peso em kg, velocidade em km/h, vida em anos e tamanho em cm.
 * Valores aproximados de um adulto grande. Os nomes ficam no cliente, na mesma ordem.
 */
// prettier-ignore
export const ANIMALS: readonly (readonly [number, number, number, number])[] = [
  [6000, 40, 70, 600], [190, 80, 14, 200], [220, 60, 15, 280], [60, 110, 12, 140], [90, 80, 14, 160],
  [1200, 60, 25, 450], [1800, 30, 45, 400], [2300, 50, 45, 380], [450, 40, 25, 250], [300, 50, 25, 220],
  [110, 30, 20, 160], [160, 40, 40, 170], [10, 30, 15, 75], [85, 70, 20, 150], [40, 60, 8, 140],
  [6, 48, 5, 75], [500, 70, 28, 240], [350, 65, 20, 230], [500, 65, 45, 300], [50, 35, 10, 120],
  [5, 0.3, 25, 60], [35, 50, 15, 200], [4.5, 48, 15, 46], [4, 70, 5, 60], [150000, 50, 90, 3000],
  [5000, 55, 60, 800], [300, 35, 45, 300], [1100, 55, 70, 450], [50, 40, 4, 400], [150, 35, 70, 110],
  [250, 0.3, 120, 120], [500, 30, 60, 450], [70, 20, 30, 260], [70, 8, 10, 500], [115, 70, 40, 210],
  [30, 9, 20, 115], [7, 80, 30, 100], [1, 320, 15, 45], [3, 60, 40, 130], [1.2, 56, 50, 85],
];

/** Cartas de comparar: `choose` com o atributo, de quem chama, e depois com a carta da mão, de todos. */
export interface TrumpsView extends GameViewBase {
  readonly id: 'trumps';
  readonly phase: 'calling' | 'choosing' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly step: number;
  readonly callerId: string;
  /** A coluna de `ANIMALS` em jogo. */
  readonly stat: number | null;
  readonly seats: readonly {
    readonly playerId: string;
    readonly cards: number;
    readonly won: number;
    readonly isReady: boolean;
    readonly animal: number | null;
    /** Levou a mesa ou, no fim, venceu a rodada. */
    readonly isBest: boolean;
  }[];
  readonly yourHand: readonly number[];
  readonly yourPick: number | null;
}

/** Pontos que vencem uma partida de Truco. */
export const TRUCO_GOAL = 12;
/** `option` da ação `choose` no Truco. De 0 a 2, é a carta da mão. */
export const TRUCO = { raise: 3, accept: 4, run: 5 } as const;

/** Uma mesa de duas ou quatro pessoas. Os lugares pares são da dupla 0 e os ímpares, da 1. */
export interface TrucoTable {
  readonly seats: readonly string[];
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** `raised`: a dupla em `waiting` responde ao pedido. `eleven`: ela decide se joga a mão de onze. */
  readonly phase: 'playing' | 'raised' | 'eleven' | 'trick' | 'hand' | 'over';
  readonly turn: string | null;
  readonly waiting: Team | null;
  readonly vira: SuitCard;
  /** O valor das quatro cartas mais fortes. */
  readonly manilha: number;
  readonly plays: readonly { readonly playerId: string; readonly card: SuitCard }[];
  /** Quem levou cada vaza da mão. Nulo: empate. */
  readonly tricks: readonly (Team | null)[];
  readonly score: readonly [number, number];
  /** Quanto a mão vale agora e, com um pedido em aberto, quanto passaria a valer. */
  readonly stake: number;
  readonly raise: number | null;
  /** Como a última mão acabou. `ran`: a outra dupla correu. */
  readonly result: {
    readonly team: Team | null;
    readonly points: number;
    readonly ran: boolean;
  } | null;
  /** As duas duplas com onze: ninguém vê as próprias cartas. */
  readonly blind: boolean;
  readonly remainingMs: number;
}

export interface TrucoView extends GameViewBase {
  readonly id: 'truco';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly tables: readonly TrucoTable[];
  readonly resting: string | null;
  /** Só o próprio jogador recebe. Nula: carta que nem ele vê. */
  readonly yourHand: readonly (SuitCard | null)[];
  /** As cartas da dupla, só na mão de onze. */
  readonly partnerHand: readonly SuitCard[];
  /** Quanto a mão passaria a valer se este jogador pedisse agora. */
  readonly canRaise: number | null;
}

/** `option` da ação `choose` no Pôquer. De `raise` em diante, os aumentos de `options.raises`. */
export const POKER = { fold: 0, call: 1, raise: 2, chips: 1_000, loan: 500 } as const;

export type PokerMove = 'blind' | 'fold' | 'check' | 'call' | 'raise' | 'allin';

export interface PokerSeat {
  readonly playerId: string;
  readonly chips: number;
  /** Fichas emprestadas a quem ficou sem nenhuma. Descontam no fim. */
  readonly loan: number;
  /** O que apostou nesta etapa. */
  readonly bet: number;
  readonly isOut: boolean;
  readonly move: PokerMove | null;
  /** Nula enquanto as cartas são segredo. */
  readonly cards: readonly SuitCard[] | null;
  /** De 0, carta alta, a 8, sequência de naipe. */
  readonly rank: number | null;
  readonly won: number;
}

/** Texas Hold'em com fichas de mentira. */
export interface PokerView extends GameViewBase {
  readonly id: 'poker';
  /** `runout`: ninguém mais pode apostar, e as cartas que faltam saem sozinhas. */
  readonly phase: 'playing' | 'runout' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly community: readonly SuitCard[];
  readonly pot: number;
  readonly blind: number;
  readonly seats: readonly PokerSeat[];
  readonly dealer: string;
  readonly turn: string | null;
  /** Só o próprio jogador recebe. */
  readonly yourHand: readonly SuitCard[];
  readonly yourRank: number | null;
  /** Só na vez. `raises`: para quanto a aposta sobe em cada aumento, do menor para o maior. */
  readonly options: {
    readonly call: number;
    readonly raises: readonly number[];
    /** O último aumento é com tudo o que a pessoa tem. */
    readonly max: number;
  } | null;
}

/** Medidas do campo, na unidade em que as posições chegam. `sampleMs`: tempo entre dois pontos do caminho. */
export const GOLF = {
  width: 160,
  height: 90,
  ball: 2.2,
  hole: 3.6,
  strokes: 6,
  sampleMs: 80,
} as const;

/** Canto de cima à esquerda, largura e altura. */
export type GolfRect = readonly [number, number, number, number];

export interface GolfCourse {
  readonly start: readonly [number, number];
  readonly hole: readonly [number, number];
  readonly walls: readonly GolfRect[];
  readonly sand: readonly GolfRect[];
  readonly water: readonly GolfRect[];
  /** Centro e raio. A bola volta com mais força. */
  readonly bumpers: readonly (readonly [number, number, number])[];
}

export interface GolfBall {
  readonly playerId: string;
  readonly x: number;
  readonly y: number;
  readonly strokes: number;
  readonly isIn: boolean;
  /** O caminho da última tacada: x e y alternados, um par a cada `GOLF.sampleMs`. */
  readonly path: readonly number[];
}

/** Minigolfe: todos tacam ao mesmo tempo, e uma bola não atrapalha a outra. */
export interface GolfView extends GameViewBase {
  readonly id: 'golf';
  readonly phase: 'aiming' | 'rolling' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `putt`. */
  readonly step: number;
  readonly course: GolfCourse;
  readonly balls: readonly GolfBall[];
  readonly ready: readonly string[];
}

/** `option` da ação `choose` no Presidente. As outras são `(força - 3) * 8 + quantidade - 1`. */
export const PRESIDENT_PASS = 120;
/** De 3, a carta mais fraca, a 15, o dois. */
export const powerOf = ({ rank }: SuitCard) => (rank === 2 ? 15 : rank);
export const presidentOption = (power: number, count: number) => (power - 3) * 8 + count - 1;

export interface PresidentSeat {
  readonly playerId: string;
  readonly cards: number;
  /** Passou, e só volta quando a mesa limpar. */
  readonly passed: boolean;
  /** De 0, o primeiro a ficar sem cartas. */
  readonly place: number | null;
  /** A colocação na rodada anterior. */
  readonly last: number | null;
}

/** Presidente: quem fica sem cartas primeiro manda, e o último entrega as melhores na rodada seguinte. */
export interface PresidentView extends GameViewBase {
  readonly id: 'president';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly seats: readonly PresidentSeat[];
  readonly turn: string | null;
  /** As cartas a vencer. Nulo: mesa limpa. */
  readonly top: { readonly playerId: string; readonly cards: readonly SuitCard[] } | null;
  /** Só o próprio jogador recebe, da mais fraca para a mais forte. */
  readonly yourHand: readonly SuitCard[];
  /** O que dá para jogar agora. Vazia fora da vez. */
  readonly options: readonly number[];
  /** As cartas trocadas no começo da rodada. */
  readonly yourSwap: {
    readonly playerId: string;
    readonly gave: readonly SuitCard[];
    readonly got: readonly SuitCard[];
  } | null;
}

export interface CardSeat {
  readonly playerId: string;
  readonly cards: number;
  /** De 0, a colocação de quem já terminou. */
  readonly place: number | null;
  /** Copas: o que já levou. Pife: as cartas em jogos, no fim. */
  readonly score: number | null;
}

/** O que os jogos de baralho de uma mesa só têm em comum. */
export interface CardTableBase extends GameViewBase {
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta nas ações. */
  readonly step: number;
  readonly seats: readonly CardSeat[];
  readonly turn: string | null;
  /** Só o próprio jogador recebe. */
  readonly yourHand: readonly SuitCard[];
}

/** Copas: `choose` com o índice da carta na mão. */
export interface HeartsView extends CardTableBase {
  readonly id: 'hearts';
  /** `trick`: a vaza completa fica à vista um instante. */
  readonly phase: 'playing' | 'trick' | 'reveal';
  readonly trick: readonly { readonly playerId: string; readonly card: SuitCard }[];
  readonly takerId: string | null;
  /** A vaza anterior, para quem perdeu o que saiu. */
  readonly lastTrick: {
    readonly takerId: string;
    readonly cards: readonly { readonly playerId: string; readonly card: SuitCard }[];
  } | null;
  /** As cartas que podem sair agora. Vazia fora da vez. */
  readonly options: readonly number[];
}

/** Duvido: `cells` com até `max` cartas da mão e `choose` para acreditar ou duvidar. */
export const CHEAT = { max: 4, believe: 0, doubt: 1 } as const;

export interface CheatView extends CardTableBase {
  readonly id: 'cheat';
  readonly phase: 'playing' | 'doubting' | 'opened' | 'reveal';
  /** O valor que quem está na vez tem de anunciar. */
  readonly rank: number;
  readonly pile: number;
  readonly claim: {
    readonly playerId: string;
    readonly count: number;
    readonly rank: number;
  } | null;
  readonly believers: readonly string[];
  /** As cartas abertas e quem levou o monte. */
  readonly result: {
    readonly cards: readonly SuitCard[];
    readonly doubterId: string;
    readonly takerId: string;
    readonly taken: number;
  } | null;
}

/** A carta sem par. */
export const OLD_MAID: SuitCard = { rank: 0, suit: 0 };

/** Mico: `choose` com a posição da carta a puxar de `targetId`. */
export interface OldMaidView extends CardTableBase {
  readonly id: 'oldmaid';
  readonly phase: 'playing' | 'reveal';
  readonly targetId: string | null;
  /** A última puxada. A carta só aparece se formou par ou para quem puxou. */
  readonly drawn: {
    readonly playerId: string;
    readonly fromId: string;
    readonly isPair: boolean;
    readonly card: SuitCard | null;
  } | null;
}

/** Pife: `choose` com o monte ou o descarte e, depois, com o índice da carta a descartar. */
export const RUMMY = { stock: 0, discard: 1 } as const;

export interface RummyView extends CardTableBase {
  readonly id: 'rummy';
  readonly phase: 'playing' | 'reveal';
  readonly pick: 'draw' | 'discard';
  readonly stock: number;
  readonly discard: SuitCard | null;
  readonly last: { readonly playerId: string; readonly from: 'stock' | 'discard' } | null;
  /** Os jogos já prontos na sua mão, em índices. */
  readonly yourMelds: readonly (readonly number[])[];
  /** O índice da carta que acabou de chegar. */
  readonly yourNew: number | null;
  readonly winnerMelds: readonly (readonly SuitCard[])[] | null;
}

/** Vazas Contadas: `choose` com o número de vazas e, depois, com o índice da carta na mão. */
export interface BidsView extends CardTableBase {
  readonly id: 'bids';
  readonly phase: 'bidding' | 'playing' | 'trick' | 'reveal';
  readonly trump: SuitCard;
  /** De quem já deu. Nulo: segredo até todos darem o seu. */
  readonly bids: readonly { readonly playerId: string; readonly bid: number | null }[];
  readonly trick: HeartsView['trick'];
  readonly takerId: string | null;
  readonly lastTrick: HeartsView['lastTrick'];
  readonly options: readonly number[];
}

export type CardTableView = BidsView | HeartsView | CheatView | OldMaidView | RummyView;

/**
 * `option` da ação `choose` no General: até 31, joga de novo os dados fora da máscara; a partir de `score`,
 * marca a linha da cartela. As linhas são os números de 1 a 6, sequência, full, quadra e general.
 */
export const YACHT = { score: 32, rolls: 3, lines: 10 } as const;

export interface YachtSeat {
  readonly playerId: string;
  readonly dice: readonly number[];
  /** Máscara dos dados que não rolaram na última jogada. */
  readonly held: number;
  readonly rolls: number;
  /** A linha marcada nesta vez. */
  readonly line: number | null;
  readonly gained: number;
  readonly total: number;
}

/** General: todos jogam os próprios dados ao mesmo tempo. */
export interface YachtView extends GameViewBase {
  readonly id: 'yacht';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly seats: readonly YachtSeat[];
  /** Só o próprio jogador recebe: cada linha marcada ou nula, e quanto os dados valem em cada uma. */
  readonly yours: {
    readonly step: number;
    readonly lines: readonly (number | null)[];
    readonly worth: readonly number[];
  } | null;
}

/** `option` da ação `choose` no Mentiroso. As outras são `(quantidade - 1) * 5 + número - 2`. */
export const LIAR = { doubt: 120, max: 24 } as const;

export interface LiarBid {
  readonly playerId: string;
  readonly count: number;
  /** De 2 a 6. O 1 vale por qualquer número. */
  readonly face: number;
}

export interface LiarView extends GameViewBase {
  readonly id: 'liar';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly seats: readonly {
    readonly playerId: string;
    readonly count: number;
    /** Nulos enquanto são segredo. */
    readonly dice: readonly number[] | null;
    readonly bid: LiarBid | null;
  }[];
  readonly turn: string | null;
  readonly bid: LiarBid | null;
  readonly total: number;
  /** Quantos dados havia de verdade, e quem se deu bem na dúvida. */
  readonly result: {
    readonly count: number;
    readonly doubterId: string;
    readonly winnerId: string;
    readonly loserId: string;
  } | null;
  /** Só o próprio jogador recebe. */
  readonly yourDice: readonly number[];
}

/** Palitos que cabem em uma mão, na Porrinha. */
export const STICKS_IN_HAND = 3;

export interface SticksView extends GameViewBase {
  readonly id: 'sticks';
  readonly phase: 'hiding' | 'guessing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`: quantos palitos esconder ou, depois, o palpite da soma. */
  readonly step: number;
  /** Na ordem dos palpites. */
  readonly seats: readonly {
    readonly playerId: string;
    readonly ready: boolean;
    readonly guess: number | null;
    /** Nulo enquanto é segredo. */
    readonly sticks: number | null;
    readonly points: number;
  }[];
  readonly turn: string | null;
  readonly total: number | null;
  /** Só o próprio jogador recebe. */
  readonly yourSticks: number | null;
}

/**
 * Ludo curto: duas peças por pessoa em uma volta de 40 casas. O progresso de uma peça vai de -1, na base, a `goal`;
 * de `track` em diante, ela já está no caminho final. `option` da ação `choose`: a peça ou `roll`, jogar o dado.
 */
export const LUDO = { track: 40, goal: 44, tokens: 2, roll: 2 } as const;

export interface LudoTable {
  readonly seats: readonly {
    readonly playerId: string;
    /** O canto do tabuleiro, de 0 a 3. */
    readonly corner: number;
    readonly tokens: readonly number[];
  }[];
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** `moved`: a jogada aparece antes de a vez passar. */
  readonly phase: 'rolling' | 'moving' | 'moved' | 'over';
  readonly turn: number;
  readonly die: number | null;
  /** As peças que podem andar. */
  readonly options: readonly number[];
  readonly move: {
    readonly seat: number;
    readonly token: number;
    readonly from: number;
    readonly to: number;
    /** Peças mandadas de volta para a base, e onde estavam. */
    readonly hits: readonly {
      readonly seat: number;
      readonly token: number;
      readonly from: number;
    }[];
  } | null;
  /** Os lugares, do primeiro ao último. Nulo enquanto joga. */
  readonly places: readonly number[] | null;
  readonly remainingMs: number;
}

export interface LudoView extends GameViewBase {
  readonly id: 'ludo';
  readonly phase: 'playing' | 'reveal';
  /** Mesas de duas a quatro pessoas. */
  readonly tables: readonly LudoTable[];
}

/** Chutes: 0 a 2 altos e 3 a 5 baixos, da esquerda para a direita. `dive + coluna`: para onde o goleiro pula. */
export const PENALTY = { dive: 6, columns: 3 } as const;
export type PenaltyResult = 'goal' | 'saved' | 'missed';

/** Pênaltis: todos chutam e defendem na mesma rodada, cada um contra uma pessoa diferente. */
export interface PenaltyView extends GameViewBase {
  readonly id: 'penalty';
  readonly phase: 'choosing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Quem já chutou e já pulou. */
  readonly ready: readonly string[];
  /** Nulos enquanto são segredo. */
  readonly shots: readonly {
    readonly kickerId: string;
    readonly keeperId: string;
    readonly kick: number | null;
    readonly dive: number | null;
    readonly result: PenaltyResult | null;
  }[];
  readonly totals: readonly {
    readonly playerId: string;
    readonly goals: number;
    readonly saves: number;
  }[];
  /** Só o próprio jogador recebe. */
  readonly yours: { readonly kick: number | null; readonly dive: number | null } | null;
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
  /** Quantas cores cada um já repetiu, na ordem de `players`. */
  readonly counts: readonly number[];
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
    /** As palavras tentadas, só no fim da rodada. */
    readonly tries: readonly string[] | null;
    readonly solved: boolean;
    readonly timeMs: number | null;
    readonly points: number | null;
  }[];
  /** Só o próprio jogador recebe. */
  readonly yourTries: readonly string[];
  readonly word: string | null;
}

/** Blefe e Frase Premiada: a mesma sequência de escrever, votar e revelar. */
export interface BluffView extends GameViewBase {
  readonly id: 'bluff' | 'quips';
  readonly phase: 'writing' | 'voting' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly prompt: string;
  /** Quem já escreveu ou, na votação, quem já votou. */
  readonly done: readonly string[];
  /** Vazia enquanto escrevem. */
  readonly options: readonly string[];
  readonly yourLie: string | null;
  /** A própria mentira, em que não se pode votar. */
  readonly yourOption: number | null;
  readonly yourChoice: number | null;
  readonly result: {
    /** A verdade ou, no Frase Premiada, as mais votadas. */
    readonly right: readonly number[];
    /** Quem escreveu cada opção. Vazio na verdade e nas mentiras do banco. */
    readonly authors: readonly (readonly string[])[];
    /** `fooled`: quantos caíram na mentira do jogador ou, no Frase Premiada, votaram na frase dele. */
    readonly entries: readonly (ScoreEntry & {
      readonly choice: number | null;
      readonly fooled: number;
    })[];
  } | null;
}

/** Quantas frases cada pessoa pode escrever na Camiseta Campeã. */
export const SHIRT_PHRASES = 3;

export interface ShirtView {
  readonly strokes: readonly Stroke[];
  readonly text: string;
  /** Cor do tecido, em ordem de chegada. */
  readonly fabric: number;
  /** Nulo até o fim da votação. `writerId` nulo: a frase veio do banco. */
  readonly credits: {
    readonly playerId: string;
    readonly artistId: string;
    readonly writerId: string | null;
  } | null;
}

export interface ShirtsView extends GameViewBase {
  readonly id: 'shirts';
  readonly phase: 'drawing' | 'writing' | 'pairing' | 'duel' | 'verdict' | 'reveal';
  /** Número a mandar de volta em `stroke`. */
  readonly step: number;
  readonly steps: number;
  /** Quem já entregou ou, no duelo, quem já votou. */
  readonly done: readonly string[];
  /** O desenho e as frases do próprio jogador. */
  readonly strokes: readonly Stroke[];
  readonly phrases: readonly string[];
  /** O que o próprio jogador tem para combinar. */
  readonly hand: {
    readonly drawings: readonly (readonly Stroke[])[];
    readonly phrases: readonly string[];
  } | null;
  readonly duel: {
    /** Número a mandar de volta em `choose`, com a camiseta em `option`. */
    readonly index: number;
    readonly count: number;
    readonly shirts: readonly ShirtView[];
    readonly voters: readonly string[];
    /** Quem votou em cada uma. Vazio até o fim da votação. */
    readonly votes: readonly (readonly string[])[];
    readonly winner: 0 | 1 | null;
  } | null;
  /** A camiseta do duelo que o próprio jogador montou: ele não vota. */
  readonly yourOption: number | null;
  readonly yourChoice: number | null;
  readonly result: { readonly shirt: ShirtView; readonly entries: readonly ScoreEntry[] } | null;
}

/** Quantas cartas ilustradas existem, de 0 em diante: `client/tales/<número>.svg`. */
export const TALE_CARDS = 72;

export interface TaleView extends GameViewBase {
  readonly id: 'tales';
  readonly phase: 'clue' | 'picking' | 'voting' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Quem conta a história da rodada. */
  readonly tellerId: string;
  readonly clue: string | null;
  /** Pistas prontas, só para quem conta. */
  readonly ideas: readonly string[];
  /** Só o próprio jogador recebe. */
  readonly hand: readonly number[];
  readonly yourCard: number | null;
  /** As cartas da mesa, sem dono. Vazia até a votação. */
  readonly table: readonly number[];
  readonly yourOption: number | null;
  readonly yourChoice: number | null;
  /** Quem já pôs a carta ou, na votação, quem já votou. */
  readonly done: readonly string[];
  readonly result: {
    /** Posição, na mesa, da carta de quem contou. */
    readonly right: number;
    /** Quantos a acharam. A pista só vale com `some`. */
    readonly verdict: 'none' | 'some' | 'all';
    /** De quem é cada carta. Nulo: veio do baralho. */
    readonly authors: readonly (string | null)[];
    readonly entries: readonly (ScoreEntry & { readonly choice: number | null })[];
  } | null;
}

export interface MemoryView extends GameViewBase {
  readonly id: 'memory';
  /** `showing`: o par errado fica à vista antes de desvirar. */
  readonly phase: 'playing' | 'showing' | 'reveal';
  readonly turn: string | null;
  readonly cards: readonly {
    /** Nula com a carta virada para baixo. */
    readonly face: Avatar | null;
    readonly ownerId: string | null;
  }[];
  readonly pairs: readonly (ScoreEntry & { readonly pairs: number })[];
}

export interface TapsView extends GameViewBase {
  readonly id: 'taps';
  readonly phase: 'waiting' | 'go' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly racers: readonly {
    readonly playerId: string;
    readonly count: number;
    readonly points: number | null;
  }[];
}

export interface BombView extends GameViewBase {
  readonly id: 'bomb';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Quem está com a bomba e, no fim da rodada, com quem ela explodiu. */
  readonly holder: string;
  /** Número da pergunta, enviado de volta na resposta. */
  readonly step: number;
  /** Depois de um erro, quanto falta para poder responder de novo. */
  readonly lockedMs: number;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly last: { readonly playerId: string; readonly right: boolean } | null;
  readonly entries: readonly ScoreEntry[] | null;
}

export interface DrawView extends GameViewBase {
  readonly id: 'draw';
  /** `choosing`: quem vai desenhar escolhe a palavra com `choose`. O número depois da última pede outras. */
  readonly phase: 'choosing' | 'drawing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly artistId: string;
  /** Só quem vai desenhar recebe. Vazia fora da escolha. */
  readonly choices: readonly string[];
  /** Quantas vezes ainda dá para pedir outras palavras. */
  readonly skips: number;
  /** Até o fim da rodada, só para quem desenha e para quem já acertou. */
  readonly word: string | null;
  /** A palavra com um traço no lugar de cada letra ainda escondida. Vazia durante a escolha. */
  readonly blanks: string;
  /** Só para o painel e para quem desenha. Sem painel, para todos. */
  readonly strokes: readonly Stroke[];
  /** Quem acertou, na ordem. */
  readonly solved: readonly string[];
  /**
   * Os últimos palpites errados, do mais recente para o mais antigo. O texto de um quase acerto só vai para
   * quem o mandou e para quem já sabe a palavra.
   */
  readonly misses: readonly {
    readonly playerId: string;
    readonly text: string | null;
    readonly isClose: boolean;
  }[];
  /** As palavras das rodadas encerradas, da mais recente para a mais antiga. */
  readonly past: readonly {
    readonly playerId: string;
    readonly word: string;
    readonly solved: number;
    readonly guessers: number;
  }[];
  readonly entries: readonly TimedEntry[] | null;
}

/** Quem Me Conhece: a escrita das perguntas. Depois dela, o jogo segue como um `ChoiceView`. */
export interface FriendsView extends GameViewBase {
  readonly id: 'friends';
  readonly phase: 'writing';
  readonly done: readonly string[];
}

/** Chefão: o grupo todo contra um robô gigante. */
export interface BossView extends GameViewBase {
  readonly id: 'boss';
  /** `fighting`: cada um responde os próprios desafios. `defending`: todos tocam na cor do ataque. */
  readonly phase: 'fighting' | 'defending' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly life: number;
  readonly maxLife: number;
  /** Energia do grupo, de 0 a 100. */
  readonly energy: number;
  /** Durante a defesa. Com um painel na sala, só ele recebe. */
  readonly attackColor: number | null;
  /** Quem já se defendeu. */
  readonly defended: readonly string[];
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** Só o próprio jogador recebe. */
  readonly challenge: QuickChallenge | null;
  readonly lockedMs: number;
  readonly fighters: readonly (ScoreEntry & {
    readonly hits: number;
    readonly blocks: number;
  })[];
  /** Preenchido em `reveal`. */
  readonly won: boolean | null;
}

/** Uma linha do manual. `key` e `value` são índices, e o que cada um significa depende da página. */
export interface DefuseRow {
  /** `symbols`: símbolo e cor. `codes`: cor e número. `wires`: cor do primeiro fio e qual cortar. */
  readonly page: 'symbols' | 'codes' | 'wires';
  readonly key: number;
  readonly value: number;
}

/** Uma pergunta rápida, só de quem a recebe. */
export interface QuickChallenge {
  readonly prompt: string;
  readonly options: readonly string[];
  readonly ink: number | null;
}

/** Cabo de Guerra: dois times, e cada acerto puxa a corda. */
export interface TugView extends GameViewBase {
  readonly id: 'tug';
  readonly phase: 'pulling' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly sides: readonly [readonly string[], readonly string[]];
  /** De -100, vitória do primeiro time, a 100, vitória do segundo. */
  readonly rope: number;
  /** Rodadas ganhas por cada time. */
  readonly wins: readonly [number, number];
  /** Nulo durante a disputa e no empate. */
  readonly winner: Team | null;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly challenge: QuickChallenge | null;
  readonly lockedMs: number;
}

/** Labirinto: todos movem o mesmo boneco, e cada aparelho só tem algumas direções. */
export interface MazeView extends GameViewBase {
  readonly id: 'maze';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly width: number;
  /** Passagens abertas de cada casa: soma de 1 (cima), 2 (direita), 4 (baixo) e 8 (esquerda). */
  readonly cells: readonly number[];
  readonly position: number;
  readonly exit: number;
  readonly stars: readonly number[];
  readonly collected: number;
  readonly won: boolean | null;
  /** Quem tem cada direção, na mesma ordem das passagens. */
  readonly holders: readonly (readonly string[])[];
}

/** Sem Palavras: o grupo joga os números em ordem crescente, sem falar. */
export interface SilentView extends GameViewBase {
  readonly id: 'silent';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly lives: number;
  /** Os últimos números na mesa, do mais novo para o mais antigo. */
  readonly pile: readonly { readonly playerId: string; readonly value: number }[];
  readonly hands: readonly { readonly playerId: string; readonly count: number }[];
  /** O último erro: quem se adiantou e os números menores que ficaram para trás. */
  readonly mistake: {
    readonly playerId: string;
    readonly value: number;
    readonly skipped: readonly { readonly playerId: string; readonly value: number }[];
  } | null;
  readonly won: boolean | null;
  /** Só o próprio jogador recebe. */
  readonly yourCards: readonly number[];
}

export const FOUR = { columns: 7, rows: 6 } as const;

/** Um tabuleiro dos jogos em duplas. */
export interface PairBoard {
  readonly players: readonly [string, string];
  /** 0 vazia, 1 e 2 a marca de cada jogador. No Quatro em Linha, da linha de cima para a de baixo. */
  readonly cells: readonly number[];
  readonly turn: 0 | 1;
  readonly moves: number;
  readonly remainingMs: number;
  /** Nulo enquanto joga. */
  readonly result: 0 | 1 | 'draw' | null;
  readonly line: readonly number[];
}

/** Jogos um contra um, com todas as duplas ao mesmo tempo. */
interface PairsView<Board extends PairBoard> extends GameViewBase {
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly boards: readonly Board[];
  /** Com número ímpar de jogadores, um descansa. */
  readonly resting: string | null;
}

export interface FourView extends PairsView<PairBoard> {
  readonly id: 'four';
}

/** Nove jogos da velha dentro de um. A casa `c` do tabuleiro pequeno `s` é a `s * 9 + c`. */
export interface UltimateBoard extends PairBoard {
  /** De cada tabuleiro pequeno: 0 em jogo, 1 e 2 quem venceu, 3 deu velha. `line` é daqui. */
  readonly owners: readonly number[];
  /** O tabuleiro pequeno em que a vez tem que jogar. Nulo: em qualquer um em jogo. */
  readonly target: number | null;
  readonly last: number | null;
}

export interface UltimateView extends PairsView<UltimateBoard> {
  readonly id: 'ultimate';
}

/** Lances de uma partida de tabuleiro. No último, vence quem tem mais peças ou pontos. */
export const TABLE_MOVES = 100;

/**
 * Tabuleiro de 8 por 8, da linha de cima para a de baixo. O primeiro jogador começa embaixo.
 * Xadrez: peão, cavalo, bispo, torre, dama e rei são 1 a 6 no primeiro jogador e 7 a 12 no segundo.
 * Damas: 1 e 2 são as pedras de cada um, 3 e 4 as damas. Reversi: 1 e 2.
 */
export interface TableBoard extends PairBoard {
  /** Lances de quem está na vez, como `casa de saída * 64 + casa de chegada`. A jogada é a posição nesta lista. */
  readonly legal: readonly number[];
  readonly last: readonly [number, number] | null;
  /** Xadrez: rei em xeque. Damas: captura obrigatória. Reversi: o outro não tinha onde jogar. */
  readonly alert: boolean;
  /** Pontos das peças no Xadrez, peças nos outros. */
  readonly totals: readonly [number, number];
  /** O que a posição não mostra. Xadrez: roques e casa do en passant. Damas: lances só de dama e peças a capturar. */
  readonly state: readonly number[];
}

export interface TableView extends PairsView<TableBoard> {
  readonly id: 'chess' | 'checkers' | 'reversi';
}

/**
 * Mancala. As casas de 0 a 5 são do primeiro jogador e a 6 é o depósito dele; de 7 a 12 e 13, do segundo.
 * A jogada é a casa, de 0 a 5, contada do lado de quem joga.
 */
export interface MancalaBoard extends PairBoard {
  /** Onde caiu a última semente. */
  readonly last: number | null;
  /** Caiu no depósito: a mesma pessoa joga de novo. */
  readonly again: boolean;
  /** Quantas sementes a última jogada capturou. */
  readonly captured: number;
}

export interface MancalaView extends PairsView<MancalaBoard> {
  readonly id: 'mancala';
}

/** Trilha. Três quadrados de oito casas: `anel * 8 + posição`, em volta a partir do canto de cima, à esquerda. */
export interface MillBoard extends PairBoard {
  readonly mode: 'place' | 'move' | 'remove';
  /** Como `saída * 32 + chegada`, iguais ao pôr e ao tirar uma peça. A jogada é a posição nesta lista. */
  readonly steps: readonly number[];
  /** Peças que cada um ainda tem para pôr. */
  readonly hands: readonly [number, number];
  readonly last: readonly [number, number] | null;
}
export interface MillView extends PairsView<MillBoard> {
  readonly id: 'mill';
}

/** Bisca. O baralho não tem 8, 9 e 10. A jogada é a posição da carta na mão. */
export interface BriscolaBoard extends PairBoard {
  /** Fica embaixo do monte e é a última a ser comprada. */
  readonly trump: SuitCard;
  /** Cartas no monte, com o trunfo. */
  readonly deck: number;
  /** A carta à espera da resposta. */
  readonly trick: { readonly side: 0 | 1; readonly card: SuitCard } | null;
  /** A última vaza, com a carta de cada lado. */
  readonly last: { readonly cards: readonly [SuitCard, SuitCard]; readonly winner: 0 | 1 } | null;
  readonly points: readonly [number, number];
}
/** Quanto vale cada carta, da mais forte para a mais fraca do naipe. São 120 pontos no baralho. */
export const BRISCOLA_VALUES: ReadonlyMap<number, number> = new Map([[14, 11], [7, 10], [13, 4], [11, 3], [12, 2], [6, 0], [5, 0], [4, 0], [3, 0], [2, 0]]); // prettier-ignore
export interface BriscolaView extends PairsView<BriscolaBoard> {
  readonly id: 'briscola';
  /** Só o próprio jogador recebe. */
  readonly yourHand: readonly SuitCard[];
}
/** Quanto cada carta soma na Escopa: o ás vale 1, e J, Q e K valem 8, 9 e 10. */
export const escopaWorth = ({ rank }: SuitCard) => (rank === 14 ? 1 : rank > 10 ? rank - 3 : rank);
/** Uma carta da mão e as da mesa que ela leva. Sem nenhuma, a carta fica na mesa. */
export interface EscopaPlay {
  readonly card: number;
  readonly takes: readonly number[];
}
/** Escopa. A jogada é a posição em `yourPlays`. */
export interface EscopaBoard extends PairBoard {
  readonly table: readonly SuitCard[];
  /** Cartas no monte. */
  readonly deck: number;
  readonly taken: readonly [number, number];
  readonly sweeps: readonly [number, number];
  /** Os pontos se a partida acabasse agora. */
  readonly points: readonly [number, number];
  readonly last: {
    readonly side: 0 | 1;
    readonly card: SuitCard;
    readonly taken: readonly SuitCard[];
    readonly isSweep: boolean;
  } | null;
}
export interface EscopaView extends PairsView<EscopaBoard> {
  readonly id: 'escopa';
  /** Só o próprio jogador recebe. */
  readonly yourHand: readonly SuitCard[];
  readonly yourPlays: readonly EscopaPlay[];
}
export type DuelBoardView =
  FourView | UltimateView | TableView | MancalaView | MillView | BriscolaView | EscopaView;

/** Os dez pinos, da frente para o fundo: `x` de -18 a 18 e `y` a distância do primeiro. A pista vai de -21 a 21. */
export const BOWLING_PINS: readonly (readonly [number, number])[] = [0, 1, 2, 3].flatMap((row) =>
  Array.from({ length: row + 1 }, (_, index) => [(index - row / 2) * 12, row * 10.4] as const),
);
export const BOWLING = { edge: 21, side: 18 } as const;
export interface BowlingBall {
  /** Onde saiu e onde chegou aos pinos. */
  readonly from: number;
  readonly to: number;
  /** Os pinos que caíram, pelo número em `BOWLING_PINS`. */
  readonly fallen: readonly number[];
}
export interface BowlingView extends GameViewBase {
  readonly id: 'bowling';
  readonly phase: 'throwing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly seats: readonly {
    readonly playerId: string;
    /** As bolas desta rodada. */
    readonly balls: readonly BowlingBall[];
    /** Pinos derrubados por bola, em cada rodada. */
    readonly frames: readonly (readonly number[])[];
    readonly total: number;
  }[];
}

/** `choose`: até 99, a jogada em `yourSteps`; `undo`, desfaz; `done`, encerra o tabuleiro. */
export const PEGS = { side: 7, undo: 100, done: 101 } as const;
/** As 33 casas da cruz, contadas de linha em linha em um quadrado de 7 × 7. */
export const PEG_CELLS: readonly number[] = Array.from({ length: 49 }, (_, cell) => cell).filter(
  (cell) => {
    const isMiddle = (at: number) => at > 1 && at < 5;
    return isMiddle(cell % 7) || isMiddle(Math.floor(cell / 7));
  },
);
export interface PegsView extends GameViewBase {
  readonly id: 'pegs';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly seats: readonly {
    readonly playerId: string;
    /** As casas com pino. */
    readonly cells: readonly number[];
    readonly isDone: boolean;
    /** Só no fim da rodada. */
    readonly points: number | null;
  }[];
  /** Como `saída * 49 + chegada`. Só o próprio jogador recebe. */
  readonly yourSteps: readonly number[];
  /** Número a mandar de volta em `choose`. */
  readonly yourStep: number;
  readonly canUndo: boolean;
}

/** `choose`: de 0 a 3, a carta a passar; `slam`, bater na mesa. */
export const DONKEY = { slam: 4 } as const;
export interface DonkeyView extends GameViewBase {
  readonly id: 'donkey';
  readonly phase: 'passing' | 'slamming' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** Quem já escolheu a carta. */
  readonly ready: readonly string[];
  /** Na ordem em que bateram. */
  readonly slams: readonly string[];
  /** Na ordem da mesa: cada um passa para o seguinte. */
  readonly seats: readonly { readonly playerId: string; readonly letters: number }[];
  /** Quem ganhou uma letra nesta rodada. */
  readonly loserId: string | null;
  /** As quatro iguais de quem fechou a mão. */
  readonly winnerHand: readonly SuitCard[] | null;
  /** Só o próprio jogador recebe. */
  readonly yourHand: readonly SuitCard[];
  /** A posição da carta que chegou. */
  readonly yourNew: number | null;
  readonly yourPick: number | null;
}

/** `choose`: de 0 a 24, a casa a marcar; `claim`, gritar bingo. */
export const BINGO = { side: 5, free: 12, claim: 25, balls: 75, winners: 3 } as const;
export const BINGO_LINES: readonly (readonly number[])[] = (() => {
  const steps = [0, 1, 2, 3, 4];
  return [
    ...steps.map((row) => steps.map((column) => row * 5 + column)),
    ...steps.map((column) => steps.map((row) => row * 5 + column)),
    steps.map((step) => step * 6),
    steps.map((step) => (step + 1) * 4),
  ];
})();
export interface BingoView extends GameViewBase {
  readonly id: 'bingo';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Na ordem do sorteio. */
  readonly balls: readonly number[];
  readonly seats: readonly {
    readonly playerId: string;
    /** Quantas casas faltam na melhor linha. */
    readonly missing: number;
    /** As casas marcadas, sem os números. */
    readonly marks: readonly number[];
    readonly place: number | null;
  }[];
  /** As cartelas premiadas, na ordem. */
  readonly winners: readonly {
    readonly playerId: string;
    readonly card: readonly number[];
    readonly line: readonly number[];
  }[];
  /** Coluna por coluna sobe de 15 em 15. O meio é zero, livre. Só o próprio jogador recebe. */
  readonly yourCard: readonly number[];
  readonly yourMarks: readonly number[];
}

/** `choose`: a letra, de 0 (A) a 25 (Z). */
export const HANGMAN = { misses: 6, letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' } as const;
export interface HangmanView extends GameViewBase {
  readonly id: 'hangman';
  readonly phase: 'answering' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly category: string;
  readonly length: number;
  readonly boards: readonly {
    readonly playerId: string;
    readonly misses: number;
    /** Quantas casas já abriu. */
    readonly found: number;
    readonly timeMs: number | null;
    readonly points: number | null;
  }[];
  /** Só no fim da rodada. */
  readonly word: string | null;
  /** Só o próprio jogador recebe. Nula a casa ainda fechada. */
  readonly yourWord: readonly (string | null)[];
  readonly yourLetters: readonly number[];
}

export const DARTS = { darts: 3 } as const;
/** Os setores do alvo, no sentido do relógio a partir do alto. */
export const DART_SECTORS: readonly number[] = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; // prettier-ignore
/** Os raios do alvo: mosca, centro, triplo e duplo. */
export const DART_RINGS = { bull: 7, center: 16, triple: [54, 64], double: [90, 100] } as const;
export interface Dart {
  readonly x: number;
  readonly y: number;
  readonly score: number;
}
export interface DartsView extends GameViewBase {
  readonly id: 'darts';
  readonly phase: 'throwing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly seats: readonly {
    readonly playerId: string;
    /** Os dardos desta rodada. */
    readonly darts: readonly Dart[];
    readonly total: number;
  }[];
}

/** As casas em que a vez pode jogar no Super Jogo da Velha. */
export function openCells({ cells, owners, target }: UltimateBoard): number[] {
  const open: number[] = [];
  for (let cell = 0; cell < cells.length; cell++) {
    const small = Math.floor(cell / 9);
    if (!cells[cell] && !owners[small] && (target === null || target === small)) open.push(cell);
  }
  return open;
}

export const CONQUEST = { columns: 7, rows: 5, starValue: 3 } as const;

/** Conquista: cada acerto dá direito a uma casa vizinha do território do time. */
export interface ConquestView extends GameViewBase {
  readonly id: 'conquest';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly sides: readonly [readonly string[], readonly string[]];
  readonly cells: readonly (Team | null)[];
  readonly stars: readonly number[];
  /** Casas de cada time, com as estrelas valendo mais. */
  readonly totals: readonly [number, number];
  readonly winner: Team | null;
  readonly step: number;
  /** Nulo quando o jogador já acertou e tem de escolher a casa. */
  readonly challenge: QuickChallenge | null;
  readonly targets: readonly number[];
  readonly lockedMs: number;
}

/** O que o painel mostra de cada cadeado da Fuga. `combo` são sempre números, a partir de zero. */
export type EscapeLock =
  /** Quatro algarismos. */
  | { readonly kind: 'code' }
  /** Os quatro símbolos na ordem certa: a posição de cada um em `symbols`. */
  | { readonly kind: 'order'; readonly symbols: readonly number[] }
  /** Uma porta entre oito. */
  | {
      readonly kind: 'doors';
      readonly doors: readonly { readonly ink: number; readonly symbol: number }[];
    }
  /** A soma dos símbolos, com dois algarismos. */
  | { readonly kind: 'sum'; readonly symbols: readonly number[] };

/** Uma pista da Fuga. As posições começam em zero. */
export type EscapeClue =
  | { readonly kind: 'digit'; readonly position: number; readonly value: number }
  /** O número desta posição é o da anterior mais `delta`. */
  | { readonly kind: 'step'; readonly position: number; readonly delta: number }
  | { readonly kind: 'first'; readonly symbol: number }
  | { readonly kind: 'after'; readonly symbol: number; readonly previous: number }
  | { readonly kind: 'notInk'; readonly ink: number }
  | { readonly kind: 'notSymbol'; readonly symbol: number }
  | { readonly kind: 'worth'; readonly symbol: number; readonly value: number };

/** Fuga: cadeados em sequência, com as pistas espalhadas pelos aparelhos e um relógio só. */
export interface EscapeView extends GameViewBase {
  readonly id: 'escape';
  readonly phase: 'searching' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `combo`. */
  readonly step: number;
  readonly opened: number;
  readonly locks: number;
  readonly lock: EscapeLock;
  /** Só as de quem recebe: vazio no painel. */
  readonly clues: readonly EscapeClue[];
  /** Última tentativa errada neste cadeado. */
  readonly lastTry: { readonly playerId: string; readonly values: readonly number[] } | null;
  readonly won: boolean | null;
}

/** Quantos valores cada cadeado pede. */
export const ESCAPE_SIZES: Readonly<Record<EscapeLock['kind'], number>> = {
  code: 4,
  order: 4,
  doors: 1,
  sum: 2,
};

/** `color`: a cor do símbolo. `code`: o número da cor do símbolo. `wires`: qual fio cortar. */
export type DefuseStep =
  | { readonly kind: 'color' | 'code'; readonly symbol: number }
  | { readonly kind: 'wires'; readonly wires: readonly number[] };

/** Desarme a Bomba: o painel mostra o problema, e os aparelhos, pedaços do manual. */
export interface DefuseView extends GameViewBase {
  readonly id: 'defuse';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly solved: number;
  readonly steps: number;
  readonly mistakes: number;
  /** Só ele aperta os botões, e nunca tem a resposta no próprio manual. */
  readonly operatorId: string;
  readonly current: DefuseStep;
  /** Vazio no painel. */
  readonly manual: readonly DefuseRow[];
  readonly won: boolean | null;
}

/** Sintonia: uma dica para o grupo achar um ponto em uma escala. */
export interface TuneView extends GameViewBase {
  readonly id: 'tune';
  readonly phase: 'clue' | 'guessing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly guideId: string;
  readonly left: string;
  readonly right: string;
  readonly clue: string | null;
  /** De 0 a 100. Até o fim, só quem dá a dica recebe. */
  readonly target: number | null;
  readonly markers: readonly { readonly playerId: string; readonly value: number }[];
  /** Quem já confirmou a marca. */
  readonly done: readonly string[];
  readonly result: {
    readonly average: number | null;
    readonly entries: readonly ScoreEntry[];
  } | null;
}

/** Duelo: dois respondem às mesmas perguntas, e o resto aposta. Quem vence continua. */
export interface DuelView extends GameViewBase {
  readonly id: 'duel';
  readonly phase: 'betting' | 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly duelists: readonly [string, string];
  readonly hits: readonly [number, number];
  /** Acertos para vencer. */
  readonly target: number;
  /** Quem já apostou. Em quem, só com as apostas fechadas. */
  readonly bets: readonly { readonly playerId: string; readonly on: 0 | 1 | null }[];
  readonly yourBet: 0 | 1 | null;
  readonly winner: 0 | 1 | null;
  /** Vitórias seguidas de quem está no lugar 0. */
  readonly streak: number;
  /** Número a mandar de volta em `choose`: a pergunta de quem duela. */
  readonly step: number;
  readonly challenge: QuickChallenge | null;
  readonly lockedMs: number;
}

/** 0 pedra, 1 papel e 2 tesoura. */
export type Hand = 0 | 1 | 2;

export interface RpsPair {
  readonly players: readonly [string, string];
  /** Vitórias no confronto. */
  readonly score: readonly [number, number];
  readonly ready: readonly [boolean, boolean];
  /** Nulos até a hora de mostrar. */
  readonly hands: readonly [Hand | null, Hand | null];
  /** Quem levou esta jogada. */
  readonly winner: 0 | 1 | 'draw' | null;
}

/** Pedra, Papel e Tesoura: mata-mata com todos ao mesmo tempo. Quem perde vira torcida de quem ganhou. */
export interface RpsView extends GameViewBase {
  readonly id: 'rps';
  readonly phase: 'choosing' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** Vitórias para passar. */
  readonly target: number;
  readonly pairs: readonly RpsPair[];
  /** Passa direto por falta de adversário. */
  readonly resting: string | null;
  /** A torcida de cada um que continua. */
  readonly crews: readonly { readonly playerId: string; readonly fans: readonly string[] }[];
  readonly yourHand: Hand | null;
  readonly champion: string | null;
}

/** Cobra, aranha, fogo, pedras e morcego. */
export type CaveTrap = 0 | 1 | 2 | 3 | 4;
/** `left`: o que a divisão deixou no chão, para quem sair. */
export type CaveCard =
  | { readonly kind: 'gems'; readonly value: number; readonly left: number }
  | { readonly kind: 'trap'; readonly trap: CaveTrap };

/** Caverna Maldita: seguir divide o tesouro, e a segunda armadilha igual leva tudo de quem ficou. */
export interface CaveView extends GameViewBase {
  readonly id: 'cave';
  readonly phase: 'choosing' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`: 0 segue e 1 sai. */
  readonly step: number;
  readonly path: readonly CaveCard[];
  readonly inside: readonly string[];
  /** Quem já decidiu, sem dizer o quê. */
  readonly decided: readonly string[];
  /** Quem saiu no último passo. */
  readonly leavers: readonly string[];
  /** Pedras que cada um lá dentro carrega. */
  readonly bag: number;
  /** Pedras salvas em todas as expedições. */
  readonly banks: readonly { readonly playerId: string; readonly gems: number }[];
  readonly cursed: boolean;
  readonly yourChoice: 0 | 1 | null;
}

/** Vidros de cada ponte e esperas de cada pessoa por travessia. */
export const BRIDGE = { length: 8, waits: 3 } as const;
export type BridgeSide = 0 | 1;

export interface BridgeWalker {
  readonly playerId: string;
  /** -1 no começo, `BRIDGE.length` do outro lado. */
  readonly row: number;
  readonly side: BridgeSide;
  readonly fell: boolean;
  readonly waits: number;
  /** Ordem de chegada, a partir de 1. */
  readonly place: number | null;
}

/** Ponte de Vidro: em cada par, só um vidro aguenta. O quebrado volta inteiro, e é preciso lembrar o lado. */
export interface BridgeView extends GameViewBase {
  readonly id: 'bridge';
  readonly phase: 'choosing' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`: 0 em cima, 1 embaixo e 2 espera. */
  readonly step: number;
  readonly walkers: readonly BridgeWalker[];
  readonly decided: readonly string[];
  readonly yourChoice: 0 | 1 | 2 | null;
}

/** Lugares da sala na Dança das Cadeiras. Nem todos têm cadeira. */
export const CHAIR_SPOTS = 12;

/** Dança das Cadeiras: a música para, e quem não achar uma cadeira sai. */
export interface ChairsView extends GameViewBase {
  readonly id: 'chairs';
  readonly phase: 'dancing' | 'sitting' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`, com o lugar em `option`. */
  readonly step: number;
  /** Quem ainda está no jogo. */
  readonly alive: readonly string[];
  readonly places: readonly { readonly playerId: string; readonly place: number }[];
  /** Quantas cadeiras há desta vez. */
  readonly count: number;
  /** Vazio com a música tocando. */
  readonly chairs: readonly { readonly spot: number; readonly playerId: string | null }[];
  /** Quem tentou sentar com a música tocando. */
  readonly early: readonly string[];
}

/** Quanto se anda na Batatinha Frita, em % do caminho por milissegundo. */
export const STATUE_SPEED = 0.01;

export interface StatueRunner {
  readonly playerId: string;
  /** De 0 a 100, no momento em que o servidor mandou o estado. */
  readonly progress: number;
  readonly running: boolean;
  /** Pego nesta parada. */
  readonly caught: boolean;
  readonly place: number | null;
}

/** Batatinha Frita: correr só enquanto a boneca está de costas. `choose`: 1 corre e 0 para. */
export interface StatueView extends GameViewBase {
  readonly id: 'statue';
  readonly phase: 'green' | 'turning' | 'red' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** O que falta da rodada inteira. */
  readonly leftMs: number;
  readonly runners: readonly StatueRunner[];
}

/** Que copo está em cada lugar depois das trocas. */
export function mixCups(
  cups: number,
  swaps: readonly (readonly [number, number])[],
): readonly number[] {
  const spots = Array.from({ length: cups }, (_, cup) => cup);
  for (const [first, second] of swaps)
    [spots[first], spots[second]] = [spots[second]!, spots[first]!];
  return spots;
}

/** Copo e Bolinha: seguir com os olhos o copo que tem a bolinha. */
export interface CupsView extends GameViewBase {
  readonly id: 'cups';
  readonly phase: 'showing' | 'mixing' | 'choosing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly cups: number;
  /** Onde a bolinha entrou. */
  readonly start: number;
  /** Os lugares que trocam de copo, um par por vez, a cada `stepMs`. */
  readonly swaps: readonly (readonly [number, number])[];
  readonly stepMs: number;
  readonly answered: readonly string[];
  readonly yourChoice: number | null;
  /** Só no fim: onde a bolinha parou. */
  readonly ball: number | null;
  readonly picks: readonly (ScoreEntry & { readonly option: number })[] | null;
}

/** Tapão: bater quando a carta for igual à contagem. */
export interface SlapView extends GameViewBase {
  readonly id: 'slap';
  readonly phase: 'playing' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `tap`. Muda a cada carta. */
  readonly step: number;
  /** A contagem, com os valores de `SuitCard`. */
  readonly count: number;
  readonly card: SuitCard;
  /** Cartas no monte. */
  readonly pile: number;
  readonly slapped: readonly string[];
  readonly result: readonly (ScoreEntry & { readonly reactionMs: number })[] | null;
  readonly totals: readonly ScoreEntry[];
}

/** Campo Minado. Em cada casa: `hidden`, de 0 a 8 minas em volta ou `found` mais o lugar de quem achou. */
export const MINES = { side: 10, count: 21, hidden: -1, found: 9 } as const;

/** As casas em volta de uma, sem sair do tabuleiro. */
export function minesAround(cell: number): readonly number[] {
  const { side } = MINES;
  const [x, y] = [cell % side, Math.floor(cell / side)];
  return [-1, 0, 1].flatMap((dy) =>
    [-1, 0, 1].flatMap((dx) => {
      const [column, row] = [x + dx, y + dy];
      const isOut = column < 0 || row < 0 || column >= side || row >= side;
      return isOut || (!dx && !dy) ? [] : [row * side + column];
    }),
  );
}

export interface BoardTotal {
  readonly playerId: string;
  readonly count: number;
}

export interface MinesView extends GameViewBase {
  readonly id: 'mines';
  readonly phase: 'playing' | 'reveal';
  readonly turn: string | null;
  /** Número a mandar de volta em `choose`, com a casa em `option`. */
  readonly step: number;
  readonly cells: readonly number[];
  readonly last: { readonly playerId: string; readonly cell: number } | null;
  /** Minas que faltam. */
  readonly left: number;
  readonly totals: readonly BoardTotal[];
}

/** Pontinhos: `side` quadrados de lado. As linhas deitadas vêm antes das em pé, de cima para baixo. */
export const DOTS = { side: 5, lines: 60 } as const;
const DOTS_FLAT = DOTS.lines / 2;

/** As linhas de um quadrado: em cima, embaixo, à esquerda e à direita. */
export function dotLines(box: number): readonly [number, number, number, number] {
  const row = Math.floor(box / DOTS.side);
  const left = DOTS_FLAT + box + row;
  return [box, box + DOTS.side, left, left + 1];
}

/** Os quadrados, um ou dois, que uma linha toca. */
export function dotBoxes(line: number): readonly number[] {
  return Array.from({ length: DOTS.side ** 2 }, (_, box) => box).filter((box) =>
    dotLines(box).includes(line),
  );
}

export interface DotsView extends GameViewBase {
  readonly id: 'dots';
  readonly phase: 'playing' | 'reveal';
  readonly turn: string | null;
  /** Número a mandar de volta em `choose`, com a linha em `option`. */
  readonly step: number;
  /** Quem fez cada linha e quem fechou cada quadrado, pelo lugar em `players`. */
  readonly lines: readonly (number | null)[];
  readonly boxes: readonly (number | null)[];
  readonly last: number | null;
  readonly totals: readonly BoardTotal[];
}

/** A arena das Cobrinhas, em casas. */
export const SNAKES = { width: 32, height: 18 } as const;

export interface SnakeRunner {
  readonly playerId: string;
  /** O começo, as curvas e a cabeça, em casas da arena. */
  readonly path: readonly number[];
  /** 0 cima, 1 direita, 2 baixo e 3 esquerda. */
  readonly heading: number;
  readonly place: number | null;
}

/** Cobrinhas: `choose` com a direção em `option`. */
export interface SnakesView extends GameViewBase {
  readonly id: 'snakes';
  readonly phase: 'waiting' | 'moving' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly snakes: readonly SnakeRunner[];
}

export interface GreedSeat {
  readonly playerId: string;
  /** A última rolagem e os dados dela que contam. */
  readonly dice: readonly number[];
  readonly kept: readonly boolean[];
  /** O que juntou na rodada e ainda pode perder. */
  readonly pot: number;
  readonly state: 'rolling' | 'stopped' | 'bust';
  readonly total: number;
  /** Número a mandar de volta em `choose`: 1 joga de novo e 0 guarda. */
  readonly step: number;
}

/** Ganância: jogar de novo ou parar antes de perder tudo. */
export interface GreedView extends GameViewBase {
  readonly id: 'greed';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly seats: readonly GreedSeat[];
}

/** Letra Queimada: uma palavra do tema por vez, sem repetir a primeira letra. */
export interface LettersView extends GameViewBase {
  readonly id: 'letters';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose` para recusar a última palavra. */
  readonly step: number;
  readonly topic: string;
  readonly letters: readonly { readonly letter: string; readonly used: boolean }[];
  readonly turn: string | null;
  readonly alive: readonly string[];
  readonly last: {
    readonly playerId: string;
    readonly word: string;
    readonly letter: string;
  } | null;
  /** Quem recusou a última palavra e quantos são precisos. */
  readonly vetoes: readonly string[];
  readonly needed: number;
  readonly canVeto: boolean;
  readonly places: readonly { readonly playerId: string; readonly place: number }[];
}

export interface UniquePick {
  readonly number: number;
  readonly players: readonly string[];
  readonly points: number;
}

/** Só Eu: o número vale para quem o escolheu sozinho. */
export interface UniqueView extends GameViewBase {
  readonly id: 'unique';
  readonly phase: 'choosing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Os números vão de 1 até aqui. */
  readonly max: number;
  readonly answered: readonly string[];
  readonly yourPick: number | null;
  /** Do maior para o menor, só na revelação. */
  readonly picks: readonly UniquePick[] | null;
}

export const SPIES = { words: 16, stop: 16, maxCount: 4 } as const;
export type SpyOwner = Team | 'neutral' | 'bomb';

/** Espiões: o capitão dá uma dica, e o time acha as próprias palavras. */
export interface SpiesView extends GameViewBase {
  readonly id: 'spies';
  readonly phase: 'clue' | 'guessing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`: a palavra, ou `SPIES.stop` para parar. */
  readonly step: number;
  readonly sides: readonly [readonly string[], readonly string[]];
  readonly captains: readonly [string, string];
  readonly turn: Team;
  readonly words: readonly {
    readonly text: string;
    readonly opened: boolean;
    /** Nulo para quem não pode saber: só os capitães recebem antes da hora. */
    readonly owner: SpyOwner | null;
  }[];
  /** Quantas faltam para cada time. */
  readonly left: readonly [number, number];
  readonly clue: { readonly text: string; readonly count: number } | null;
  /** Quantas ainda podem ser abertas nesta vez. */
  readonly tries: number;
  readonly votes: readonly { readonly playerId: string; readonly option: number }[];
  readonly winner: Team | null;
}

/** `value` nulo: um botão. Com número, um seletor de 1 a `SHIP.levels`. */
export interface ShipControl {
  readonly name: string;
  readonly value: number | null;
}

export const SHIP = { controls: 4, levels: 4 } as const;

/** Pane na Nave: cada aparelho tem uma parte do painel e recebe ordens para o painel dos outros. */
export interface ShipView extends GameViewBase {
  readonly id: 'ship';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Casco da nave, de 0 a 100. */
  readonly hull: number;
  readonly completed: number;
  readonly goal: number;
  /** Seus controles. Na ação, `option` é a posição vezes 10, mais o valor do seletor. */
  readonly controls: readonly ShipControl[];
  /** A ordem que só você vê. */
  readonly order: {
    readonly id: number;
    readonly name: string;
    readonly value: number | null;
    readonly remainingMs: number;
  } | null;
  readonly won: boolean | null;
}

export interface DominoTile {
  readonly a: number;
  readonly b: number;
}

/** Dominó: a mesa no painel e a mão no aparelho. Quem não pode jogar compra sozinho ou passa. */
export interface DominoView extends GameViewBase {
  readonly id: 'domino';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  /** Da ponta esquerda para a direita, já viradas. */
  readonly chain: readonly DominoTile[];
  readonly turn: string;
  readonly pile: number;
  readonly hands: readonly { readonly playerId: string; readonly count: number }[];
  /** O que aconteceu sozinho desde a última peça. */
  readonly events: readonly {
    readonly playerId: string;
    readonly drew: number;
    readonly passed: boolean;
  }[];
  /** Na ação, `option` é a posição na mão vezes 2, mais 1 para a ponta direita. */
  readonly yourHand: readonly (DominoTile & { readonly left: boolean; readonly right: boolean })[];
  readonly winner: string | null;
  /** O jogo travou: ganhou quem tinha menos pontos na mão. */
  readonly blocked: boolean;
}

/** Onde cada um está. Nulo: fora do tabuleiro. */
export type BoardFrame = readonly { readonly playerId: string; readonly cell: number | null }[];

export const RACE = { cells: 28, columns: 7, highest: 6 } as const;
export type RaceCell = 'boost' | 'trap' | 'star' | 'swap' | null;

/** Corrida Maluca: todos escolhem em segredo quanto andar, e quem repete o número anda menos. */
export interface RaceView extends GameViewBase {
  readonly id: 'race';
  readonly phase: 'choosing' | 'moving' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly track: readonly RaceCell[];
  /** Os quadros da última jogada. O último é a posição atual. */
  readonly frames: readonly BoardFrame[];
  readonly chosen: readonly string[];
  readonly picks: readonly {
    readonly playerId: string;
    readonly value: number;
    readonly moved: number;
  }[];
  readonly yourPick: number | null;
  readonly winners: readonly string[];
}

export const SUMO = { moves: 3 } as const;

/** Sumô: cada um programa três passos, e todos andam juntos. Quem cai da plataforma sai. */
export interface SumoView extends GameViewBase {
  readonly id: 'sumo';
  readonly phase: 'planning' | 'running' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `combo`: 0 cima, 1 direita, 2 baixo, 3 esquerda e 4 parado. */
  readonly step: number;
  readonly columns: number;
  readonly rows: number;
  /** Quantas voltas da borda já caíram, e quantas terão caído no fim desta jogada. */
  readonly fallen: number;
  readonly falling: number;
  readonly frames: readonly BoardFrame[];
  readonly planned: readonly string[];
  readonly alive: readonly string[];
  readonly winners: readonly string[];
}

export const FLEET = { columns: 8, rows: 6 } as const;

export interface Sea {
  readonly shots: readonly { readonly cell: number; readonly hit: boolean }[];
  /** Só os afundados, ou todos para o dono do mar e no fim. */
  readonly ships: readonly { readonly cells: readonly number[]; readonly sunk: boolean }[];
  /** Navios de pé. */
  readonly left: number;
}

/** Batalha Naval: todos os tiros de uma rodada caem juntos. */
export interface FleetView extends GameViewBase {
  readonly id: 'fleet';
  readonly phase: 'aiming' | 'showing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly sides: readonly [readonly string[], readonly string[]];
  /** O mar de cada time. Um time atira no do outro. */
  readonly seas: readonly [Sea, Sea];
  /** As miras do seu time. Vazio no painel. */
  readonly aims: readonly { readonly playerId: string; readonly cell: number }[];
  /** Quem já gastou os tiros. */
  readonly ready: readonly string[];
  readonly yourShots: number;
  /** Onde caíram os últimos tiros, no mar de cada time. */
  readonly last: readonly [readonly number[], readonly number[]];
  readonly winner: Team | null;
}

export const TYCOON = {
  cells: 20,
  highest: 6,
  money: 300,
  maxLevel: 3,
  salary: 60,
  gift: 50,
  tax: 50,
  /** Parte do preço, por nível. */
  rent: 0.4,
} as const;

export interface TycoonCell {
  readonly kind: 'start' | 'lot' | 'gift' | 'tax';
  readonly price: number;
  readonly owner: string | null;
  /** 0 sem dono, 1 terreno e, depois, uma casa por nível. */
  readonly level: number;
}

/** Magnata: todos andam pela cidade ao mesmo tempo. O dinheiro de cada um só aparece no aparelho dele. */
export interface TycoonView extends GameViewBase {
  readonly id: 'tycoon';
  readonly phase: 'choosing' | 'moving' | 'buying' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly cells: readonly TycoonCell[];
  /** Uma casa por quadro. O último é a posição atual. */
  readonly frames: readonly BoardFrame[];
  /** Quem já decidiu nesta etapa ou não tem o que decidir. */
  readonly ready: readonly string[];
  /** Aluguéis pagos nesta volta. */
  readonly rents: readonly {
    readonly from: string;
    readonly to: string;
    readonly amount: number;
  }[];
  readonly yourMoney: number | null;
  /** O que entrou e saiu do seu bolso nesta volta. */
  readonly yourChange: number;
  /** Os dois números que você pode andar. `option` é a posição. */
  readonly yourSteps: readonly number[];
  readonly yourPick: number | null;
  /** Compra ou obra à venda para você. `option` 1 aceita. */
  readonly yourOffer: { readonly cell: number; readonly price: number } | null;
  /** Dinheiro e imóveis de todos, só no fim. */
  readonly fortunes: readonly { readonly playerId: string; readonly worth: number }[];
}

export const AUCTION = { money: 100, maxMoney: 120, step: 5 } as const;

/** A pista de cada um sobre o valor do lote. Todas são verdade. */
export type AuctionClue =
  | { readonly kind: 'over' | 'under'; readonly value: number }
  | { readonly kind: 'between'; readonly low: number; readonly high: number };

/** Leilão: lances secretos. Os iguais se anulam, e o maior que sobrar leva o lote. */
export interface AuctionView extends GameViewBase {
  readonly id: 'auction';
  readonly phase: 'bidding' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly ready: readonly string[];
  readonly purses: readonly { readonly playerId: string; readonly money: number }[];
  readonly yourClue: AuctionClue | null;
  readonly yourBid: number | null;
  readonly result: {
    readonly value: number;
    readonly winner: string | null;
    readonly bids: readonly {
      readonly playerId: string;
      readonly bid: number;
      readonly tied: boolean;
    }[];
  } | null;
}

/** Cartas: 0 a 5 suspeitos, 6 a 11 objetos e 12 a 17 salas. */
export const DETECTIVE = { perKind: 6, visits: 8 } as const;

/** Detetive: cada visita a uma sala descarta uma carta. Quem encontra alguém ganha outra pista. */
export interface DetectiveView extends GameViewBase {
  readonly id: 'detective';
  readonly phase: 'choosing' | 'moving' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`, com a sala, ou em `combo`, com a acusação. */
  readonly step: number;
  readonly visit: number;
  readonly chosen: readonly string[];
  /** Sala de cada um depois da última visita. */
  readonly places: readonly { readonly playerId: string; readonly room: number | null }[];
  /** Quem já errou uma acusação. */
  readonly wrong: readonly string[];
  readonly yourKnown: readonly number[];
  /** O que você descobriu na última visita. `from`: quem contou. */
  readonly yourFinds: readonly { readonly card: number; readonly from: string | null }[];
  readonly yourChoice: number | 'accusation' | null;
  readonly solution: readonly [number, number, number] | null;
  readonly winners: readonly string[];
}

/** 0 praia, 1 floresta, 2 montanha e 3 lago. */
export const TREASURE = { columns: 8, rows: 6, lake: 3, shovels: 3 } as const;

/** Um fato sobre a casa do tesouro. */
export type TreasureFact =
  | { readonly kind: 'terrain' | 'near'; readonly terrain: number; readonly not: boolean }
  /** Metade de cima, da direita, de baixo ou da esquerda. */
  | { readonly kind: 'half'; readonly side: number }
  | { readonly kind: 'distance'; readonly landmark: number; readonly steps: number };

/** Caça ao Tesouro: cada aparelho tem um pedaço das pistas, e juntas elas só servem em uma casa. */
export interface TreasureView extends GameViewBase {
  readonly id: 'treasure';
  readonly phase: 'searching' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`. */
  readonly step: number;
  readonly terrain: readonly number[];
  readonly landmarks: readonly number[];
  readonly dug: readonly number[];
  readonly shovels: number;
  readonly votes: readonly { readonly playerId: string; readonly cell: number }[];
  readonly yourFacts: readonly TreasureFact[];
  readonly treasure: number | null;
  readonly won: boolean | null;
}

export interface StopView extends GameViewBase {
  readonly id: 'stop';
  readonly phase: 'writing' | 'reviewing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly letter: string;
  readonly topics: readonly string[];
  /** Quem completou tudo primeiro. */
  readonly stopperId: string | null;
  /** Quem terminou de escrever ou de conferir. */
  readonly done: readonly string[];
  readonly yourAnswers: readonly string[];
  /** Vazia enquanto escrevem. O índice vai em `choose` para rejeitar ou voltar atrás. */
  readonly entries: readonly {
    readonly topic: number;
    readonly text: string;
    readonly authors: readonly string[];
    /** Começa com a letra sorteada. */
    readonly fits: boolean;
    readonly rejections: readonly string[];
    readonly valid: boolean;
  }[];
  readonly scores: readonly ScoreEntry[] | null;
}

export interface WordGroup {
  /** De 0 a 3: a cor. */
  readonly group: number;
  readonly name: string;
  readonly cells: readonly number[];
}

export interface GroupsView extends GameViewBase {
  readonly id: 'groups';
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly words: readonly string[];
  readonly boards: readonly {
    readonly playerId: string;
    readonly found: number;
    readonly lives: number;
    readonly timeMs: number | null;
    readonly points: number | null;
  }[];
  readonly yourFound: readonly WordGroup[];
  /** A última tentativa errada. `near`: três das quatro eram do mesmo grupo. */
  readonly yourLast: 'near' | 'wrong' | null;
  /** As tentativas erradas, em índices das palavras. */
  readonly yourTries: readonly (readonly number[])[];
  readonly solution: readonly WordGroup[] | null;
}

/** O que os quebra-cabeças têm em comum. */
export interface PuzzleBase extends GameViewBase {
  readonly phase: 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  readonly boards: readonly {
    readonly playerId: string;
    /** Quanto já preencheu, certo ou não. */
    readonly count: number;
    /** O tabuleiro como está. Nulo enquanto daria para copiar a resposta. */
    readonly cells: readonly number[] | null;
    /** No lugar de `cells`: 1 nas casas preenchidas, sem dizer com o quê. Na Senha, uma linha por tentativa, com 1 para cada acerto e 2 para cada símbolo fora do lugar. */
    readonly filled: readonly number[] | null;
    readonly timeMs: number | null;
    readonly points: number | null;
  }[];
  readonly yourCells: readonly number[];
  readonly solution: readonly number[] | null;
}

/** Em `cells`, as casas das rainhas. */
export interface QueensView extends PuzzleBase {
  readonly id: 'queens';
  readonly size: number;
  /** Quanto `count` precisa ter para o tabuleiro estar cheio. */
  readonly total: number;
  /** A região de cada casa. */
  readonly regions: readonly number[];
}

/** Um sinal entre a casa e a da direita, ou a de baixo. */
export interface SunSign {
  readonly cell: number;
  readonly isRight: boolean;
  readonly isEqual: boolean;
}

/** Sol e Lua. Em `cells`, todas as casas: 0 vazia, 1 sol e 2 lua. */
export interface SunsView extends PuzzleBase {
  readonly id: 'suns';
  readonly size: number;
  readonly total: number;
  readonly given: readonly number[];
  readonly signs: readonly SunSign[];
}

/** Caminho. Em `cells`, as casas do traço, em ordem. */
export interface PathView extends PuzzleBase {
  readonly id: 'path';
  readonly size: number;
  readonly total: number;
  /** A casa de cada número. */
  readonly numbers: readonly number[];
}

/** Sudoku de 1 a 6. Em `cells`, todas as casas: 0 vazia. */
export interface SudokuView extends PuzzleBase {
  readonly id: 'sudoku';
  readonly size: number;
  readonly total: number;
  readonly given: readonly number[];
}

/** Deslize. Em `cells`, a peça de cada casa: 0 é o buraco. */
export interface SlideView extends PuzzleBase {
  readonly id: 'slide';
  readonly size: number;
  readonly total: number;
  readonly given: readonly number[];
}

/** O tabuleiro depois de empurrar a peça de `cell`, e as que estiverem no caminho, para o buraco. */
export function slideTile(size: number, tiles: readonly number[], cell: number): readonly number[] {
  const hole = tiles.indexOf(0);
  const isSameRow = Math.floor(hole / size) === Math.floor(cell / size);
  if (cell === hole || (!isSameRow && hole % size !== cell % size)) return tiles;
  const step = (isSameRow ? 1 : size) * Math.sign(cell - hole);
  const next = [...tiles];
  for (let at = hole; at !== cell; at += step) next[at] = next[at + step]!;
  next[cell] = 0;
  return next;
}

/** Quantos níveis de líquido cabem em um frasco. */
export const FLASK_LEVELS = 4;

/** Frascos. Em `cells`, a cor de cada nível, de baixo para cima, frasco por frasco: 0 é vazio. */
export interface FlasksView extends PuzzleBase {
  readonly id: 'flasks';
  /** Quantas cores. */
  readonly size: number;
  readonly total: number;
  readonly given: readonly number[];
}

/** Cheio e de uma cor só. */
export const isFlaskDone = (flask: readonly number[]): boolean =>
  !!flask[0] && flask.every((color) => color === flask[0]);

/**
 * Os frascos depois de despejar `from` em `to`: vai junto tudo o que for da cor de cima, até encher.
 * Só entra em um frasco vazio ou sobre a mesma cor. Se não puder, volta o mesmo `cells`.
 */
export function pourFlask(cells: readonly number[], from: number, to: number): readonly number[] {
  const levelsOf = (flask: number) => cells.slice(flask * FLASK_LEVELS, (flask + 1) * FLASK_LEVELS);
  const heightOf = (flask: number) => levelsOf(flask).filter(Boolean).length;
  const [source, target] = [heightOf(from), heightOf(to)];
  if (from === to || !source || target === FLASK_LEVELS || isFlaskDone(levelsOf(from)))
    return cells;
  const color = levelsOf(from)[source - 1]!;
  if (target && levelsOf(to)[target - 1] !== color) return cells;
  const next = [...cells];
  for (let moved = 0; moved < source && target + moved < FLASK_LEVELS; moved++) {
    const at = from * FLASK_LEVELS + source - 1 - moved;
    if (next[at] !== color) break;
    next[at] = 0;
    next[to * FLASK_LEVELS + target + moved] = color;
  }
  return next;
}

/** Canos. Em `cells`, os quartos de volta de cada um. */
export interface PipesView extends PuzzleBase {
  readonly id: 'pipes';
  readonly size: number;
  readonly total: number;
  /** As bocas de cada cano antes de girar, com os bits de `PIPE_SIDES`. A água sai do meio. */
  readonly pipes: readonly number[];
}

/** Os lados de um cano, no sentido do relógio. `back`: a boca que encaixa do outro lado. */
export const PIPE_SIDES = [
  { bit: 1, back: 4, dx: 0, dy: -1 },
  { bit: 2, back: 8, dx: 1, dy: 0 },
  { bit: 4, back: 1, dx: 0, dy: 1 },
  { bit: 8, back: 2, dx: -1, dy: 0 },
] as const;

export const turnPipe = (pipe: number, turns: number): number => {
  const by = turns % 4;
  return ((pipe << by) | (pipe >> (4 - by))) & 15;
};

/** Aonde a água chega a partir do meio. */
export function wetPipes(size: number, pipes: readonly number[]): readonly number[] {
  const wet = [Math.floor((size * size) / 2)];
  for (const cell of wet)
    for (const { bit, back, dx, dy } of PIPE_SIDES) {
      const [x, y] = [(cell % size) + dx, Math.floor(cell / size) + dy];
      const next = y * size + x;
      const isInside = x >= 0 && y >= 0 && x < size && y < size;
      if (isInside && pipes[cell]! & bit && pipes[next]! & back && !wet.includes(next))
        wet.push(next);
    }
  return wet;
}

/** Uma tentativa de senha. `exact`: no lugar certo. `near`: fora do lugar. */
export interface CodeTry {
  readonly values: readonly number[];
  readonly exact: number;
  readonly near: number;
}

/** Senha. `size` são as casas, `total`, as tentativas, e `count`, as já usadas. */
export interface CodeView extends PuzzleBase {
  readonly id: 'code';
  readonly size: number;
  readonly total: number;
  readonly symbols: number;
  readonly yourTries: readonly CodeTry[];
}

/** Os que se resolvem em um tabuleiro. */
export type BoardPuzzleView =
  QueensView | SunsView | PathView | SudokuView | SlideView | PipesView | FlasksView;
export type PuzzleView = BoardPuzzleView | CodeView;

/** Telefone Desenhado: cada álbum passa de mão em mão, uma frase e um desenho por vez. */
export interface TelephoneView extends GameViewBase {
  readonly id: 'telephone';
  readonly phase: 'working' | 'album' | 'reveal';
  /** Número a mandar de volta em `stroke`. */
  readonly step: number;
  readonly steps: number;
  /** Quem já entregou ou, no álbum, quem já escolheu. */
  readonly done: readonly string[];
  /** Só para o próprio jogador. `strokes`: o desenho a descrever ou, em `draw`, o que já fez. */
  readonly task: {
    readonly kind: 'write' | 'draw' | 'describe';
    readonly text: string | null;
    readonly strokes: readonly Stroke[];
  } | null;
  readonly album: {
    /** Número a mandar de volta em `choose`, com o passo preferido em `option`. */
    readonly index: number;
    readonly count: number;
    /** Quantos passos o álbum tem. `pages` traz os que já apareceram. */
    readonly total: number;
    readonly isComplete: boolean;
    readonly pages: readonly {
      readonly playerId: string;
      readonly text: string | null;
      readonly strokes: readonly Stroke[];
      /** Só no fim. */
      readonly likes: readonly string[];
    }[];
  } | null;
  readonly yourLike: number | null;
}

export interface TabooView extends GameViewBase {
  /** `mimic`: sem palavras proibidas. `whoami`: todos veem a carta, menos `speakerId`. */
  readonly id: 'taboo' | 'mimic' | 'whoami';
  readonly phase: 'ready' | 'playing' | 'reveal';
  readonly round: number;
  readonly rounds: number;
  /** Número a mandar de volta em `choose`: 0 acertaram, 1 pular, 2 disse uma proibida. */
  readonly step: number;
  readonly language: Language;
  readonly sides: readonly [readonly string[], readonly string[]];
  readonly turn: Team;
  readonly speakerId: string;
  readonly hits: readonly [number, number];
  /** As cartas desta vez, na ordem. */
  readonly log: readonly {
    readonly word: string;
    readonly result: 'right' | 'skipped' | 'broken';
  }[];
  /** Só para quem pode ver. Nunca no painel. */
  readonly card: { readonly word: string; readonly forbidden: readonly string[] } | null;
}

export type GameView =
  | SevenHalfView
  | TrumpsView
  | ShirtsView
  | TaleView
  | StopView
  | GroupsView
  | QueensView
  | SunsView
  | PathView
  | SudokuView
  | SlideView
  | FlasksView
  | PipesView
  | CodeView
  | TelephoneView
  | TabooView
  | TycoonView
  | AuctionView
  | DetectiveView
  | TreasureView
  | DominoView
  | RaceView
  | SumoView
  | FleetView
  | DuelView
  | RpsView
  | CaveView
  | BridgeView
  | ChairsView
  | StatueView
  | CupsView
  | SlapView
  | MinesView
  | DotsView
  | SnakesView
  | GreedView
  | LettersView
  | UniqueView
  | SpiesView
  | ShipView
  | EscapeView
  | TugView
  | MazeView
  | SilentView
  | FourView
  | UltimateView
  | TableView
  | MancalaView
  | MillView
  | TrucoView
  | GolfView
  | PokerView
  | LudoView
  | PenaltyView
  | DonkeyView
  | BingoView
  | HangmanView
  | DartsView
  | BowlingView
  | PegsView
  | BriscolaView
  | EscopaView
  | CardTableView
  | PresidentView
  | YachtView
  | LiarView
  | SticksView
  | ConquestView
  | DefuseView
  | TuneView
  | BossView
  | DrawView
  | FriendsView
  | GuessView
  | ImpostorView
  | ReflexView
  | ChoiceView
  | LastCardView
  | BlackjackView
  | SequenceView
  | WordView
  | BluffView
  | MemoryView
  | TapsView
  | BombView;
