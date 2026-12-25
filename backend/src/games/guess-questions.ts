export interface Question {
  readonly text: string;
  readonly unit: string;
  readonly answer: number;
  /** Distância da resposta em que a pontuação chega a zero. */
  readonly tolerance: number;
}

/** Só fatos estáveis: nada de recordes, populações ou contagens que mudam com o tempo. */
export const QUESTIONS: readonly Question[] = [
  { text: 'Quantos ossos tem o corpo de um adulto?', unit: 'ossos', answer: 206, tolerance: 120 },
  { text: 'Quantas teclas tem um piano comum?', unit: 'teclas', answer: 88, tolerance: 45 },
  {
    text: 'Quantos estados o Brasil tem, sem contar o Distrito Federal?',
    unit: 'estados',
    answer: 26,
    tolerance: 10,
  },
  {
    text: 'Em que ano o ser humano pisou na Lua pela primeira vez?',
    unit: '',
    answer: 1969,
    tolerance: 25,
  },
  { text: 'Quantos minutos tem um dia?', unit: 'minutos', answer: 1440, tolerance: 700 },
  { text: 'Quantas peças tem um dominó comum?', unit: 'peças', answer: 28, tolerance: 15 },
  {
    text: 'Quantas cartas tem um baralho, sem os curingas?',
    unit: 'cartas',
    answer: 52,
    tolerance: 20,
  },
  { text: 'Quantas casas tem um tabuleiro de xadrez?', unit: 'casas', answer: 64, tolerance: 40 },
  {
    text: 'Quantas peças há no início de uma partida de xadrez?',
    unit: 'peças',
    answer: 32,
    tolerance: 16,
  },
  {
    text: 'Quantos metros tem a estátua do Cristo Redentor, sem o pedestal?',
    unit: 'metros',
    answer: 30,
    tolerance: 25,
  },
  {
    text: 'Quantos metros de altitude tem o Monte Everest?',
    unit: 'metros',
    answer: 8849,
    tolerance: 4000,
  },
  { text: 'Em que ano o Brasil declarou a independência?', unit: '', answer: 1822, tolerance: 60 },
  { text: 'Em que ano o Titanic afundou?', unit: '', answer: 1912, tolerance: 30 },
  {
    text: 'Quantos dentes tem um adulto, com os sisos?',
    unit: 'dentes',
    answer: 32,
    tolerance: 14,
  },
  { text: 'Quantos segundos tem uma hora?', unit: 'segundos', answer: 3600, tolerance: 1800 },
  {
    text: 'Quantos elementos tem a tabela periódica?',
    unit: 'elementos',
    answer: 118,
    tolerance: 60,
  },
  {
    text: 'Quantos metros de altura tem a Torre Eiffel, com as antenas?',
    unit: 'metros',
    answer: 330,
    tolerance: 180,
  },
  {
    text: 'Em que ano o Brasil ganhou a primeira Copa do Mundo masculina?',
    unit: '',
    answer: 1958,
    tolerance: 25,
  },
  { text: 'Quantos corações tem um polvo?', unit: 'corações', answer: 3, tolerance: 4 },
  {
    text: 'Quantos quilômetros tem uma maratona, arredondando?',
    unit: 'km',
    answer: 42,
    tolerance: 20,
  },
  {
    text: 'Qual a distância média da Terra à Lua, em milhares de km?',
    unit: 'mil km',
    answer: 384,
    tolerance: 250,
  },
  {
    text: 'Quantos mil km a luz percorre por segundo, arredondando?',
    unit: 'mil km',
    answer: 300,
    tolerance: 200,
  },
  { text: 'Em que ano caiu o Muro de Berlim?', unit: '', answer: 1989, tolerance: 20 },
  { text: 'Em que ano foi lançado o primeiro iPhone?', unit: '', answer: 2007, tolerance: 8 },
  { text: 'Quantas letras tem o alfabeto português?', unit: 'letras', answer: 26, tolerance: 6 },
  { text: 'Quantos lados tem um icoságono?', unit: 'lados', answer: 20, tolerance: 12 },
];
