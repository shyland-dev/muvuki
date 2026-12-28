import { GAMES, TAGS_OF, type GameId, type GameTag } from '@muvuki/shared';

/** Os textos de um idioma que a busca lê. */
export interface SearchTexts {
  readonly games: Readonly<Record<string, { readonly name: string; readonly description: string }>>;
  readonly tags: Readonly<Record<GameTag, string>>;
}

/** Outros nomes pelos quais as pessoas procuram cada jogo, nos três idiomas. */
const ALIASES: Partial<Readonly<Record<GameId, string>>> = {
  bingo: 'tombola vispora',
  blackjack: 'blackjack 21 pontoon',
  bluff: 'fibbage mentira',
  bowling: 'boliche bowling bolos',
  bridge: 'round 6 squid game vidro',
  briscola: 'briscola brisca',
  checkers: 'dama checkers draughts',
  chess: 'chess ajedrez',
  code: 'mastermind codigo',
  conquest: 'war risk territorio',
  cups: 'copos vasos shell game',
  darts: 'dardo darts',
  detective: 'clue cluedo',
  donkey: 'burro em pe spoons',
  dots: 'timbiriche dots and boxes',
  draw: 'gartic pictionary desenho desenhar',
  flasks: 'water sort liquidos cores tubos',
  fleet: 'battleship guerra naval',
  four: 'connect four ligue 4 conecta 4',
  greed: 'farkle dados',
  groups: 'conexo conexoes connections',
  hangman: 'enforcado ahorcado hangman',
  hearts: 'hearts corazones',
  impostor: 'spyfall among us espiao',
  lastcard: 'uno mau mau crazy eights',
  liar: 'dudo perudo liars dice',
  likely: 'most likely to',
  mancala: 'awale kalah',
  mill: 'moinho morris molino',
  mines: 'minesweeper buscaminas bomba',
  oldmaid: 'old maid',
  pegs: 'peg solitaire senku',
  penalty: 'futebol futbol soccer gol',
  poker: 'poker texas holdem',
  quips: 'quiplash',
  quiz: 'trivia perguntas preguntas',
  reversi: 'othello',
  rps: 'jokenpo jo ken po piedra papel tijera',
  rummy: 'pif paf cacheta rummy',
  sequence: 'genius simon',
  slide: 'puzzle 15 quebra cabeca numeros',
  snakes: 'snake tron',
  spies: 'codenames codigo secreto',
  statue: 'round 6 squid game luz verde red light green light',
  sticks: 'palitinho chinos',
  stop: 'adedonha adedanha tutti frutti scattergories',
  suns: 'tango binario takuzu',
  taboo: 'taboo tabu',
  telephone: 'gartic phone telefone sem fio',
  truco: 'truco paulista mineiro',
  tune: 'wavelength',
  tycoon: 'banco imobiliario monopoly',
  ultimate: 'jogo da velha tic tac toe gato tres en raya',
  word: 'termo wordle',
  yacht: 'yahtzee yam generala dados',
};

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Erros de digitação perdoados: nenhum em palavra curta, que já bate com muita coisa. */
const slips = (word: string) => (word.length < 4 ? 0 : word.length < 7 ? 1 : 2);

/** Se `word` vira `target`, ou o começo dela, com poucas letras trocadas, a mais, a menos ou invertidas. */
function isNear(word: string, target: string): boolean {
  const limit = slips(word);
  if (!limit || target.length < word.length - limit) return false;
  let before: number[] = [];
  let row = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let i = 1; i <= word.length; i++) {
    const next = [i];
    for (let j = 1; j <= target.length; j++) {
      const isSame = word[i - 1] === target[j - 1];
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + Number(!isSame));
      if (i > 1 && j > 1 && word[i - 1] === target[j - 2] && word[i - 2] === target[j - 1])
        next[j] = Math.min(next[j]!, before[j - 2]! + 1);
    }
    before = row;
    row = next;
  }
  // Quem ainda está digitando só escreveu o começo.
  return Math.min(...row.slice(Math.max(0, word.length - limit))) <= limit;
}

/**
 * Busca em todos os idiomas ao mesmo tempo, sem acentos. Devolve os jogos do mais ao menos provável:
 * o nome começa assim, uma palavra do nome ou apelido começa assim, o nome contém, e a descrição ou a categoria.
 * Sem nenhum desses, vale o que parece um erro de digitação.
 */
export function createGameSearch(languages: readonly SearchTexts[]) {
  const index = GAMES.map(({ id }) => {
    const names = languages.map(({ games }) => plain(games[id]!.name));
    const about = languages.map(({ games, tags }) =>
      plain(
        [games[id]!.name, games[id]!.description, ...TAGS_OF[id].map((tag) => tags[tag])].join(' '),
      ),
    );
    const words = [...names, ALIASES[id] ?? ''].map((text) => text.split(' ').filter(Boolean));
    return { id, names, about, words };
  });
  type Entry = (typeof index)[number];

  const rank = ({ names, about, words }: Entry, search: string, wanted: readonly string[]) => {
    if (names.some((name) => name.startsWith(search))) return 4;
    if (words.some((list) => wanted.every((word) => list.some((item) => item.startsWith(word)))))
      return 3;
    if (names.some((name) => wanted.every((word) => name.includes(word)))) return 2;
    return Number(about.some((text) => wanted.every((word) => text.includes(word))));
  };

  return (text: string): readonly GameId[] => {
    const search = plain(text);
    if (!search) return index.map(({ id }) => id);
    const wanted = search.split(' ');
    const ranked = index
      .map((entry) => ({ id: entry.id, rank: rank(entry, search, wanted) }))
      .filter((entry) => entry.rank)
      .sort((a, b) => b.rank - a.rank);
    if (ranked.length) return ranked.map(({ id }) => id);
    return index
      .filter(({ words }) =>
        words.some((list) =>
          wanted.every((word) => list.some((item) => item.startsWith(word) || isNear(word, item))),
        ),
      )
      .map(({ id }) => id);
  };
}
