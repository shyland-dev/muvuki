import type { Localized } from '@muvuki/shared';

export interface Question {
  /** Pergunta e unidade da resposta. */
  readonly text: Localized<readonly [string, string]>;
  readonly answer: number;
  /** Distância da resposta em que a pontuação chega a zero. */
  readonly tolerance: number;
}

/** Só fatos estáveis: nada de recordes, populações ou contagens que mudam com o tempo. */
export const QUESTIONS: readonly Question[] = [
  {
    text: {
      pt: ['Quantos ossos tem o corpo de um adulto?', 'ossos'],
      en: ['How many bones does an adult body have?', 'bones'],
      es: ['¿Cuántos huesos tiene el cuerpo de un adulto?', 'huesos'],
    },
    answer: 206,
    tolerance: 120,
  },
  {
    text: {
      pt: ['Quantas teclas tem um piano comum?', 'teclas'],
      en: ['How many keys does a standard piano have?', 'keys'],
      es: ['¿Cuántas teclas tiene un piano común?', 'teclas'],
    },
    answer: 88,
    tolerance: 45,
  },
  {
    text: {
      pt: ['Quantos estados o Brasil tem, sem contar o Distrito Federal?', 'estados'],
      en: ['How many states does Brazil have, not counting the Federal District?', 'states'],
      es: ['¿Cuántos estados tiene Brasil, sin contar el Distrito Federal?', 'estados'],
    },
    answer: 26,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Em que ano o ser humano pisou na Lua pela primeira vez?', ''],
      en: ['In what year did humans first walk on the Moon?', ''],
      es: ['¿En qué año pisó el ser humano la Luna por primera vez?', ''],
    },
    answer: 1969,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Quantos minutos tem um dia?', 'minutos'],
      en: ['How many minutes are in a day?', 'minutes'],
      es: ['¿Cuántos minutos tiene un día?', 'minutos'],
    },
    answer: 1440,
    tolerance: 700,
  },
  {
    text: {
      pt: ['Quantas peças tem um dominó comum?', 'peças'],
      en: ['How many tiles are in a standard domino set?', 'tiles'],
      es: ['¿Cuántas fichas tiene un dominó común?', 'fichas'],
    },
    answer: 28,
    tolerance: 15,
  },
  {
    text: {
      pt: ['Quantas cartas tem um baralho, sem os curingas?', 'cartas'],
      en: ['How many cards are in a deck, without the jokers?', 'cards'],
      es: ['¿Cuántas cartas tiene una baraja de póker, sin los comodines?', 'cartas'],
    },
    answer: 52,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Quantas casas tem um tabuleiro de xadrez?', 'casas'],
      en: ['How many squares does a chessboard have?', 'squares'],
      es: ['¿Cuántas casillas tiene un tablero de ajedrez?', 'casillas'],
    },
    answer: 64,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Quantas peças há no início de uma partida de xadrez?', 'peças'],
      en: ['How many pieces are on the board at the start of a chess game?', 'pieces'],
      es: ['¿Cuántas piezas hay al inicio de una partida de ajedrez?', 'piezas'],
    },
    answer: 32,
    tolerance: 16,
  },
  {
    text: {
      pt: ['Quantos metros tem a estátua do Cristo Redentor, sem o pedestal?', 'metros'],
      en: [
        'How many meters tall is the Christ the Redeemer statue, without its pedestal?',
        'meters',
      ],
      es: ['¿Cuántos metros mide la estatua del Cristo Redentor, sin el pedestal?', 'metros'],
    },
    answer: 30,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Quantos metros de altitude tem o Monte Everest?', 'metros'],
      en: ['How many meters high is Mount Everest?', 'meters'],
      es: ['¿Cuántos metros de altitud tiene el monte Everest?', 'metros'],
    },
    answer: 8849,
    tolerance: 4000,
  },
  {
    text: {
      pt: ['Em que ano o Brasil declarou a independência?', ''],
      en: ['In what year did Brazil declare independence?', ''],
      es: ['¿En qué año declaró Brasil su independencia?', ''],
    },
    answer: 1822,
    tolerance: 60,
  },
  {
    text: {
      pt: ['Em que ano o Titanic afundou?', ''],
      en: ['In what year did the Titanic sink?', ''],
      es: ['¿En qué año se hundió el Titanic?', ''],
    },
    answer: 1912,
    tolerance: 30,
  },
  {
    text: {
      pt: ['Quantos dentes tem um adulto, com os sisos?', 'dentes'],
      en: ['How many teeth does an adult have, counting wisdom teeth?', 'teeth'],
      es: ['¿Cuántos dientes tiene un adulto, con las muelas del juicio?', 'dientes'],
    },
    answer: 32,
    tolerance: 14,
  },
  {
    text: {
      pt: ['Quantos segundos tem uma hora?', 'segundos'],
      en: ['How many seconds are in an hour?', 'seconds'],
      es: ['¿Cuántos segundos tiene una hora?', 'segundos'],
    },
    answer: 3600,
    tolerance: 1800,
  },
  {
    text: {
      pt: ['Quantos elementos tem a tabela periódica?', 'elementos'],
      en: ['How many elements are in the periodic table?', 'elements'],
      es: ['¿Cuántos elementos tiene la tabla periódica?', 'elementos'],
    },
    answer: 118,
    tolerance: 60,
  },
  {
    text: {
      pt: ['Quantos metros de altura tem a Torre Eiffel, com as antenas?', 'metros'],
      en: ['How many meters tall is the Eiffel Tower, counting its antennas?', 'meters'],
      es: ['¿Cuántos metros de altura tiene la Torre Eiffel, con las antenas?', 'metros'],
    },
    answer: 330,
    tolerance: 180,
  },
  {
    text: {
      pt: ['Em que ano o Brasil ganhou a primeira Copa do Mundo masculina?', ''],
      en: ["In what year did Brazil win its first men's World Cup?", ''],
      es: ['¿En qué año ganó Brasil su primer Mundial masculino?', ''],
    },
    answer: 1958,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Quantos corações tem um polvo?', 'corações'],
      en: ['How many hearts does an octopus have?', 'hearts'],
      es: ['¿Cuántos corazones tiene un pulpo?', 'corazones'],
    },
    answer: 3,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos quilômetros tem uma maratona, arredondando?', 'km'],
      en: ['How many kilometers long is a marathon, rounded?', 'km'],
      es: ['¿Cuántos kilómetros tiene un maratón, redondeando?', 'km'],
    },
    answer: 42,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Qual a distância média da Terra à Lua, em milhares de km?', 'mil km'],
      en: [
        'What is the average distance from the Earth to the Moon, in thousands of km?',
        'thousand km',
      ],
      es: ['¿Cuál es la distancia media de la Tierra a la Luna, en miles de km?', 'mil km'],
    },
    answer: 384,
    tolerance: 250,
  },
  {
    text: {
      pt: ['Quantos mil km a luz percorre por segundo, arredondando?', 'mil km'],
      en: ['How many thousand km does light travel per second, rounded?', 'thousand km'],
      es: ['¿Cuántos miles de km recorre la luz por segundo, redondeando?', 'mil km'],
    },
    answer: 300,
    tolerance: 200,
  },
  {
    text: {
      pt: ['Em que ano caiu o Muro de Berlim?', ''],
      en: ['In what year did the Berlin Wall fall?', ''],
      es: ['¿En qué año cayó el Muro de Berlín?', ''],
    },
    answer: 1989,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano foi lançado o primeiro iPhone?', ''],
      en: ['In what year was the first iPhone released?', ''],
      es: ['¿En qué año se lanzó el primer iPhone?', ''],
    },
    answer: 2007,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantas letras tem o alfabeto português?', 'letras'],
      en: ['How many letters are in the Portuguese alphabet?', 'letters'],
      es: ['¿Cuántas letras tiene el alfabeto portugués?', 'letras'],
    },
    answer: 26,
    tolerance: 6,
  },
  {
    text: {
      pt: ['Quantos lados tem um icoságono?', 'lados'],
      en: ['How many sides does an icosagon have?', 'sides'],
      es: ['¿Cuántos lados tiene un icoságono?', 'lados'],
    },
    answer: 20,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantos jogadores um time de futebol tem em campo?', 'jogadores'],
      en: ['How many players does a soccer team have on the field?', 'players'],
      es: ['¿Cuántos jugadores tiene un equipo de fútbol en la cancha?', 'jugadores'],
    },
    answer: 11,
    tolerance: 5,
  },
  {
    text: {
      pt: ['Quantos anos durou a Guerra dos Cem Anos?', 'anos'],
      en: ["How many years did the Hundred Years' War last?", 'years'],
      es: ['¿Cuántos años duró la Guerra de los Cien Años?', 'años'],
    },
    answer: 116,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano Cabral chegou ao Brasil?', ''],
      en: ['In what year did the Portuguese explorer Cabral reach Brazil?', ''],
      es: ['¿En qué año llegó el portugués Cabral a Brasil?', ''],
    },
    answer: 1500,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano Colombo chegou à América?', ''],
      en: ['In what year did Columbus reach the Americas?', ''],
      es: ['¿En qué año llegó Colón a América?', ''],
    },
    answer: 1492,
    tolerance: 50,
  },
  {
    text: {
      pt: ['Em que ano a escravidão foi abolida no Brasil?', ''],
      en: ['In what year was slavery abolished in Brazil?', ''],
      es: ['¿En qué año se abolió la esclavitud en Brasil?', ''],
    },
    answer: 1888,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano foi proclamada a República no Brasil?', ''],
      en: ['In what year did Brazil become a republic?', ''],
      es: ['¿En qué año se proclamó la República en Brasil?', ''],
    },
    answer: 1889,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano Brasília foi inaugurada?', ''],
      en: ['In what year was Brasília inaugurated?', ''],
      es: ['¿En qué año se inauguró Brasilia?', ''],
    },
    answer: 1960,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano começou a Primeira Guerra Mundial?', ''],
      en: ['In what year did World War I begin?', ''],
      es: ['¿En qué año empezó la Primera Guerra Mundial?', ''],
    },
    answer: 1914,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano terminou a Segunda Guerra Mundial?', ''],
      en: ['In what year did World War II end?', ''],
      es: ['¿En qué año terminó la Segunda Guerra Mundial?', ''],
    },
    answer: 1945,
    tolerance: 15,
  },
  {
    text: {
      pt: ['Em que ano começou a Revolução Francesa?', ''],
      en: ['In what year did the French Revolution begin?', ''],
      es: ['¿En qué año empezó la Revolución francesa?', ''],
    },
    answer: 1789,
    tolerance: 50,
  },
  {
    text: {
      pt: ['Em que ano os Estados Unidos declararam a independência?', ''],
      en: ['In what year did the United States declare independence?', ''],
      es: ['¿En qué año declararon su independencia los Estados Unidos?', ''],
    },
    answer: 1776,
    tolerance: 50,
  },
  {
    text: {
      pt: ['Em que ano começou a circular o Real?', ''],
      en: ["In what year did Brazil's currency, the real, start circulating?", ''],
      es: ['¿En qué año empezó a circular el real, la moneda de Brasil?', ''],
    },
    answer: 1994,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Em que ano a Copa do Mundo foi disputada no Brasil pela primeira vez?', ''],
      en: ['In what year did Brazil first host the World Cup?', ''],
      es: ['¿En qué año organizó Brasil su primer Mundial?', ''],
    },
    answer: 1950,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano estreou o primeiro filme Toy Story?', ''],
      en: ['In what year was the first Toy Story movie released?', ''],
      es: ['¿En qué año se estrenó la primera película de Toy Story?', ''],
    },
    answer: 1995,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Em que ano foi lançado o primeiro PlayStation, no Japão?', ''],
      en: ['In what year was the first PlayStation released in Japan?', ''],
      es: ['¿En qué año se lanzó la primera PlayStation en Japón?', ''],
    },
    answer: 1994,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Em que ano o YouTube foi criado?', ''],
      en: ['In what year was YouTube created?', ''],
      es: ['¿En qué año se creó YouTube?', ''],
    },
    answer: 2005,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Em que ano aconteceu o primeiro Rock in Rio?', ''],
      en: ['In what year did the first Rock in Rio festival take place?', ''],
      es: ['¿En qué año fue el primer festival Rock in Rio?', ''],
    },
    answer: 1985,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Em que ano Santos Dumont voou com o 14-Bis em Paris?', ''],
      en: ['In what year did Santos-Dumont fly the 14-bis in Paris?', ''],
      es: ['¿En qué año voló Santos Dumont con el 14-bis en París?', ''],
    },
    answer: 1906,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Quantos segundos tem um dia?', 'segundos'],
      en: ['How many seconds are in a day?', 'seconds'],
      es: ['¿Cuántos segundos tiene un día?', 'segundos'],
    },
    answer: 86400,
    tolerance: 40000,
  },
  {
    text: {
      pt: ['Quantas horas tem uma semana?', 'horas'],
      en: ['How many hours are in a week?', 'hours'],
      es: ['¿Cuántas horas tiene una semana?', 'horas'],
    },
    answer: 168,
    tolerance: 80,
  },
  {
    text: {
      pt: ['Quantos minutos tem uma semana?', 'minutos'],
      en: ['How many minutes are in a week?', 'minutes'],
      es: ['¿Cuántos minutos tiene una semana?', 'minutos'],
    },
    answer: 10080,
    tolerance: 5000,
  },
  {
    text: {
      pt: ['Quantos dias tem um ano bissexto?', 'dias'],
      en: ['How many days are in a leap year?', 'days'],
      es: ['¿Cuántos días tiene un año bisiesto?', 'días'],
    },
    answer: 366,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Quantos graus tem a soma dos ângulos de um triângulo?', 'graus'],
      en: ['How many degrees do the angles of a triangle add up to?', 'degrees'],
      es: ['¿Cuántos grados suman los ángulos de un triángulo?', 'grados'],
    },
    answer: 180,
    tolerance: 90,
  },
  {
    text: {
      pt: ['Quantos lados tem um dodecágono?', 'lados'],
      en: ['How many sides does a dodecagon have?', 'sides'],
      es: ['¿Cuántos lados tiene un dodecágono?', 'lados'],
    },
    answer: 12,
    tolerance: 6,
  },
  {
    text: {
      pt: ['Quantas faces tem um dado comum?', 'faces'],
      en: ['How many faces does a standard die have?', 'faces'],
      es: ['¿Cuántas caras tiene un dado común?', 'caras'],
    },
    answer: 6,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Qual é a soma de todos os números de 1 a 100?', ''],
      en: ['What is the sum of all the numbers from 1 to 100?', ''],
      es: ['¿Cuánto suman todos los números del 1 al 100?', ''],
    },
    answer: 5050,
    tolerance: 3000,
  },
  {
    text: {
      pt: ['Quanto é 17 vezes 23?', ''],
      en: ['What is 17 times 23?', ''],
      es: ['¿Cuánto es 17 por 23?', ''],
    },
    answer: 391,
    tolerance: 150,
  },
  {
    text: {
      pt: ['Quanto é 2 elevado a 10?', ''],
      en: ['What is 2 to the 10th power?', ''],
      es: ['¿Cuánto es 2 elevado a 10?', ''],
    },
    answer: 1024,
    tolerance: 600,
  },
  {
    text: {
      pt: ['Quantas arestas tem um cubo?', 'arestas'],
      en: ['How many edges does a cube have?', 'edges'],
      es: ['¿Cuántas aristas tiene un cubo?', 'aristas'],
    },
    answer: 12,
    tolerance: 6,
  },
  {
    text: {
      pt: ['Quantos gramas tem uma arroba, no Brasil?', 'gramas'],
      en: ['How many grams are in an arroba, a Brazilian unit of weight?', 'grams'],
      es: ['¿Cuántos gramos tiene una arroba en Brasil?', 'gramos'],
    },
    answer: 15000,
    tolerance: 8000,
  },
  {
    text: {
      pt: ['Quantos metros quadrados tem um hectare?', 'm²'],
      en: ['How many square meters are in a hectare?', 'm²'],
      es: ['¿Cuántos metros cuadrados tiene una hectárea?', 'm²'],
    },
    answer: 10000,
    tolerance: 8000,
  },
  {
    text: {
      pt: ['Quantas patas tem uma aranha?', 'patas'],
      en: ['How many legs does a spider have?', 'legs'],
      es: ['¿Cuántas patas tiene una araña?', 'patas'],
    },
    answer: 8,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantas patas tem uma lagosta, contando as garras?', 'patas'],
      en: ['How many legs does a lobster have, counting the claws?', 'legs'],
      es: ['¿Cuántas patas tiene una langosta de mar, contando las pinzas?', 'patas'],
    },
    answer: 10,
    tolerance: 5,
  },
  {
    text: {
      pt: ['Quantos dentes de leite tem uma criança?', 'dentes'],
      en: ['How many baby teeth does a child have?', 'teeth'],
      es: ['¿Cuántos dientes de leche tiene un niño?', 'dientes'],
    },
    answer: 20,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Quantos pares de cromossomos tem o ser humano?', 'pares'],
      en: ['How many pairs of chromosomes do humans have?', 'pairs'],
      es: ['¿Cuántos pares de cromosomas tiene el ser humano?', 'pares'],
    },
    answer: 23,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantos dias dura, em média, a gestação de uma elefanta?', 'dias'],
      en: ["How many days does an elephant's pregnancy last, on average?", 'days'],
      es: ['¿Cuántos días dura, en promedio, la gestación de una elefanta?', 'días'],
    },
    answer: 660,
    tolerance: 300,
  },
  {
    text: {
      pt: ['Quantas vértebras tem o pescoço de uma girafa?', 'vértebras'],
      en: ["How many vertebrae are in a giraffe's neck?", 'vertebrae'],
      es: ['¿Cuántas vértebras tiene el cuello de una jirafa?', 'vértebras'],
    },
    answer: 7,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantos braços tem um polvo?', 'braços'],
      en: ['How many arms does an octopus have?', 'arms'],
      es: ['¿Cuántos brazos tiene un pulpo?', 'brazos'],
    },
    answer: 8,
    tolerance: 4,
  },
  {
    text: {
      pt: ['A quantos graus Celsius a água ferve ao nível do mar?', '°C'],
      en: ['At how many degrees Celsius does water boil at sea level?', '°C'],
      es: ['¿A cuántos grados Celsius hierve el agua al nivel del mar?', '°C'],
    },
    answer: 100,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Quantos graus Fahrenheit equivalem a 0 °C?', '°F'],
      en: ['How many degrees Fahrenheit is 0 °C?', '°F'],
      es: ['¿Cuántos grados Fahrenheit equivalen a 0 °C?', '°F'],
    },
    answer: 32,
    tolerance: 30,
  },
  {
    text: {
      pt: ['Quantos planetas tem o Sistema Solar?', 'planetas'],
      en: ['How many planets are in the Solar System?', 'planets'],
      es: ['¿Cuántos planetas tiene el sistema solar?', 'planetas'],
    },
    answer: 8,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos minutos a luz do Sol leva para chegar à Terra, arredondando?', 'minutos'],
      en: ['How many minutes does sunlight take to reach the Earth, rounded?', 'minutes'],
      es: ['¿Cuántos minutos tarda la luz del Sol en llegar a la Tierra, redondeando?', 'minutos'],
    },
    answer: 8,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Qual é o número atômico do ouro?', ''],
      en: ['What is the atomic number of gold?', ''],
      es: ['¿Cuál es el número atómico del oro?', ''],
    },
    answer: 79,
    tolerance: 50,
  },
  {
    text: {
      pt: ['Qual é o número atômico do oxigênio?', ''],
      en: ['What is the atomic number of oxygen?', ''],
      es: ['¿Cuál es el número atómico del oxígeno?', ''],
    },
    answer: 8,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantos países fazem fronteira com o Brasil, contando a Guiana Francesa?', ''],
      en: ['How many countries and territories border Brazil, counting French Guiana?', ''],
      es: ['¿Cuántos países y territorios limitan con Brasil, contando la Guayana Francesa?', ''],
    },
    answer: 10,
    tolerance: 5,
  },
  {
    text: {
      pt: ['Quantos países da África têm o português como língua oficial?', 'países'],
      en: ['How many African countries have Portuguese as an official language?', 'countries'],
      es: ['¿Cuántos países de África tienen el portugués como lengua oficial?', 'países'],
    },
    answer: 6,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos estados tem o Nordeste do Brasil?', 'estados'],
      en: ["How many states are in Brazil's Northeast region?", 'states'],
      es: ['¿Cuántos estados tiene el Nordeste de Brasil?', 'estados'],
    },
    answer: 9,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos estados têm os Estados Unidos?', 'estados'],
      en: ['How many states does the United States have?', 'states'],
      es: ['¿Cuántos estados tienen los Estados Unidos?', 'estados'],
    },
    answer: 50,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Quantas estrelas tem a bandeira do Brasil?', 'estrelas'],
      en: ['How many stars are on the flag of Brazil?', 'stars'],
      es: ['¿Cuántas estrellas tiene la bandera de Brasil?', 'estrellas'],
    },
    answer: 27,
    tolerance: 14,
  },
  {
    text: {
      pt: ['Quantas listras tem a bandeira dos Estados Unidos?', 'listras'],
      en: ['How many stripes are on the flag of the United States?', 'stripes'],
      es: ['¿Cuántas franjas tiene la bandera de los Estados Unidos?', 'franjas'],
    },
    answer: 13,
    tolerance: 7,
  },
  {
    text: {
      pt: ['Quantos metros de altitude tem o Pico da Neblina, o mais alto do Brasil?', 'metros'],
      en: ['How many meters high is Pico da Neblina, the highest peak in Brazil?', 'meters'],
      es: ['¿Cuántos metros de altitud tiene el Pico da Neblina, el más alto de Brasil?', 'metros'],
    },
    answer: 2995,
    tolerance: 1500,
  },
  {
    text: {
      pt: ['Quantos metros tem uma piscina olímpica?', 'metros'],
      en: ['How many meters long is an Olympic swimming pool?', 'meters'],
      es: ['¿Cuántos metros de largo tiene una piscina olímpica?', 'metros'],
    },
    answer: 50,
    tolerance: 25,
  },
  {
    text: {
      pt: ['A que altura fica o aro da cesta de basquete, em centímetros?', 'cm'],
      en: ['How high is a basketball hoop, in centimeters?', 'cm'],
      es: ['¿A qué altura está el aro de baloncesto, en centímetros?', 'cm'],
    },
    answer: 305,
    tolerance: 100,
  },
  {
    text: {
      pt: ['Quantos jogadores cada time de basquete tem em quadra?', 'jogadores'],
      en: ['How many players does each basketball team have on the court?', 'players'],
      es: ['¿Cuántos jugadores tiene cada equipo de baloncesto en la cancha?', 'jugadores'],
    },
    answer: 5,
    tolerance: 3,
  },
  {
    text: {
      pt: ['Quantas bolas há em uma mesa de sinuca americana, com a branca?', 'bolas'],
      en: ['How many balls are on an American pool table, counting the cue ball?', 'balls'],
      es: ['¿Cuántas bolas hay en una mesa de billar americano, con la blanca?', 'bolas'],
    },
    answer: 16,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantos quilates tem o ouro puro?', 'quilates'],
      en: ['How many karats is pure gold?', 'karats'],
      es: ['¿Cuántos quilates tiene el oro puro?', 'quilates'],
    },
    answer: 24,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantas cordas tem uma harpa de concerto?', 'cordas'],
      en: ['How many strings does a concert harp have?', 'strings'],
      es: ['¿Cuántas cuerdas tiene un arpa de concierto?', 'cuerdas'],
    },
    answer: 47,
    tolerance: 30,
  },
  {
    text: {
      pt: ['Quantas sinfonias Beethoven completou?', 'sinfonias'],
      en: ['How many symphonies did Beethoven complete?', 'symphonies'],
      es: ['¿Cuántas sinfonías completó Beethoven?', 'sinfonías'],
    },
    answer: 9,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantos livros tem a série principal de Harry Potter?', 'livros'],
      en: ['How many books are in the main Harry Potter series?', 'books'],
      es: ['¿Cuántos libros tiene la serie principal de Harry Potter?', 'libros'],
    },
    answer: 7,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos anões ajudam a Branca de Neve?', 'anões'],
      en: ['How many dwarfs help Snow White?', 'dwarfs'],
      es: ['¿Cuántos enanitos ayudan a Blancanieves?', 'enanitos'],
    },
    answer: 7,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos dálmatas aparecem no título do filme da Disney?', 'dálmatas'],
      en: ['How many Dalmatians are in the title of the Disney movie?', 'Dalmatians'],
      es: ['¿Cuántos dálmatas aparecen en el título de la película de Disney?', 'dálmatas'],
    },
    answer: 101,
    tolerance: 60,
  },
  {
    text: {
      pt: ['Quantos sonetos de Shakespeare foram publicados em 1609?', 'sonetos'],
      en: ['How many Shakespeare sonnets were published in 1609?', 'sonnets'],
      es: ['¿Cuántos sonetos de Shakespeare se publicaron en 1609?', 'sonetos'],
    },
    answer: 154,
    tolerance: 100,
  },
  {
    text: {
      pt: ['Quantos versos tem um soneto?', 'versos'],
      en: ['How many lines does a sonnet have?', 'lines'],
      es: ['¿Cuántos versos tiene un soneto?', 'versos'],
    },
    answer: 14,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantas peças tem um cubo mágico 3x3, sem contar os centros?', 'peças'],
      en: ["How many pieces does a 3x3 Rubik's Cube have, not counting the centers?", 'pieces'],
      es: ['¿Cuántas piezas tiene un cubo de Rubik 3x3, sin contar los centros?', 'piezas'],
    },
    answer: 20,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantos pontos somam os dois lados opostos de um dado?', 'pontos'],
      en: ['How many dots do two opposite sides of a die add up to?', 'dots'],
      es: ['¿Cuántos puntos suman dos caras opuestas de un dado?', 'puntos'],
    },
    answer: 7,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Quantos pontos tem um dado comum, somando todas as faces?', 'pontos'],
      en: ['How many dots does a standard die have in total?', 'dots'],
      es: ['¿Cuántos puntos tiene un dado común, sumando todas las caras?', 'puntos'],
    },
    answer: 21,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantos dias Mercúrio leva para dar uma volta no Sol?', 'dias'],
      en: ['How many days does Mercury take to orbit the Sun?', 'days'],
      es: ['¿Cuántos días tarda Mercurio en dar una vuelta al Sol?', 'días'],
    },
    answer: 88,
    tolerance: 60,
  },
  {
    text: {
      pt: ['Quantos metros por segundo o som percorre no ar?', 'm/s'],
      en: ['How many meters per second does sound travel through air?', 'm/s'],
      es: ['¿A cuántos metros por segundo viaja el sonido en el aire?', 'm/s'],
    },
    answer: 343,
    tolerance: 250,
  },
  {
    text: {
      pt: ['Quantos números há na roleta europeia, contando o zero?', 'números'],
      en: ['How many numbers are on a European roulette wheel, counting zero?', 'numbers'],
      es: ['¿Cuántos números hay en la ruleta europea, contando el cero?', 'números'],
    },
    answer: 37,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano foram os primeiros Jogos Olímpicos modernos?', ''],
      en: ['In what year were the first modern Olympic Games?', ''],
      es: ['¿En qué año fueron los primeros Juegos Olímpicos modernos?', ''],
    },
    answer: 1896,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano a penicilina foi descoberta?', ''],
      en: ['In what year was penicillin discovered?', ''],
      es: ['¿En qué año se descubrió la penicilina?', ''],
    },
    answer: 1928,
    tolerance: 40,
  },
  {
    text: {
      pt: ['Em que ano estreou o primeiro filme Star Wars?', ''],
      en: ['In what year did the first Star Wars movie come out?', ''],
      es: ['¿En qué año se estrenó la primera película de Star Wars?', ''],
    },
    answer: 1977,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Em que ano os irmãos Wright fizeram o primeiro voo?', ''],
      en: ['In what year did the Wright brothers make their first flight?', ''],
      es: ['¿En qué año hicieron los hermanos Wright su primer vuelo?', ''],
    },
    answer: 1903,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Em que ano o Brasil ganhou a quinta Copa do Mundo masculina?', ''],
      en: ["In what year did Brazil win its fifth men's World Cup?", ''],
      es: ['¿En qué año ganó Brasil su quinta Copa del Mundo masculina?', ''],
    },
    answer: 2002,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Em que ano começou a Segunda Guerra Mundial?', ''],
      en: ['In what year did World War II begin?', ''],
      es: ['¿En qué año empezó la Segunda Guerra Mundial?', ''],
    },
    answer: 1939,
    tolerance: 15,
  },
  {
    text: {
      pt: ['Em que ano o Facebook foi criado?', ''],
      en: ['In what year was Facebook created?', ''],
      es: ['¿En qué año se creó Facebook?', ''],
    },
    answer: 2004,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Em que ano foi lançado Super Mario Bros., no Japão?', ''],
      en: ['In what year was Super Mario Bros. released in Japan?', ''],
      es: ['¿En qué año salió Super Mario Bros. en Japón?', ''],
    },
    answer: 1985,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Em que ano saiu a versão final de Minecraft?', ''],
      en: ['In what year did the full version of Minecraft come out?', ''],
      es: ['¿En qué año salió la versión final de Minecraft?', ''],
    },
    answer: 2011,
    tolerance: 10,
  },
  {
    text: {
      pt: ['Em que ano estreou O Cantor de Jazz, marco do cinema falado?', ''],
      en: ['In what year did The Jazz Singer, a landmark of sound film, come out?', ''],
      es: ['¿En qué año se estrenó El cantor de jazz, hito del cine sonoro?', ''],
    },
    answer: 1927,
    tolerance: 25,
  },
  {
    text: {
      pt: ['Quantos ossos tem uma mão?', 'ossos'],
      en: ['How many bones are in one hand?', 'bones'],
      es: ['¿Cuántos huesos tiene una mano?', 'huesos'],
    },
    answer: 27,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Quantos metros tem o Burj Khalifa, em Dubai?', 'metros'],
      en: ['How many meters tall is the Burj Khalifa in Dubai?', 'meters'],
      es: ['¿Cuántos metros mide el Burj Khalifa, en Dubái?', 'metros'],
    },
    answer: 828,
    tolerance: 400,
  },
  {
    text: {
      pt: ['Quantos metros tem a Estátua da Liberdade, com o pedestal?', 'metros'],
      en: ['How many meters tall is the Statue of Liberty, with its pedestal?', 'meters'],
      es: ['¿Cuántos metros mide la Estatua de la Libertad, con el pedestal?', 'metros'],
    },
    answer: 93,
    tolerance: 60,
  },
  {
    text: {
      pt: ['Quantos quilômetros tem o diâmetro da Terra?', 'km'],
      en: ["How many kilometers is Earth's diameter?", 'km'],
      es: ['¿Cuántos kilómetros mide el diámetro de la Tierra?', 'km'],
    },
    answer: 12742,
    tolerance: 7000,
  },
  {
    text: {
      pt: ['A quantos milhões de km a Terra fica do Sol, arredondando?', 'milhões de km'],
      en: ['How many million km is Earth from the Sun, rounded?', 'million km'],
      es: ['¿A cuántos millones de km está la Tierra del Sol, redondeando?', 'millones de km'],
    },
    answer: 150,
    tolerance: 90,
  },
  {
    text: {
      pt: ['Quantos dias terrestres dura um ano em Marte?', 'dias'],
      en: ['How many Earth days does a year on Mars last?', 'days'],
      es: ['¿Cuántos días terrestres dura un año en Marte?', 'días'],
    },
    answer: 687,
    tolerance: 350,
  },
  {
    text: {
      pt: ['De quantos em quantos anos o cometa Halley volta, em média?', 'anos'],
      en: ["About how many years pass between visits of Halley's Comet?", 'years'],
      es: ['¿Cada cuántos años vuelve el cometa Halley, en promedio?', 'años'],
    },
    answer: 76,
    tolerance: 45,
  },
  {
    text: {
      pt: ['Quantas luas tem Marte?', 'luas'],
      en: ['How many moons does Mars have?', 'moons'],
      es: ['¿Cuántas lunas tiene Marte?', 'lunas'],
    },
    answer: 2,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Qual é o número atômico do ferro?', ''],
      en: ['What is the atomic number of iron?', ''],
      es: ['¿Cuál es el número atómico del hierro?', ''],
    },
    answer: 26,
    tolerance: 20,
  },
  {
    text: {
      pt: ['Quantas patas tem um caranguejo, contando as garras?', 'patas'],
      en: ['How many legs does a crab have, counting its claws?', 'legs'],
      es: ['¿Cuántas patas tiene un cangrejo, contando las pinzas?', 'patas'],
    },
    answer: 10,
    tolerance: 6,
  },
  {
    text: {
      pt: ['Quantas partes tem o estômago de uma vaca?', 'partes'],
      en: ["How many compartments does a cow's stomach have?", 'compartments'],
      es: ['¿Cuántas partes tiene el estómago de una vaca?', 'partes'],
    },
    answer: 4,
    tolerance: 4,
  },
  {
    text: {
      pt: ['Em quantos dias o ovo de galinha choca?', 'dias'],
      en: ['How many days does a chicken egg take to hatch?', 'days'],
      es: ['¿En cuántos días eclosiona un huevo de gallina?', 'días'],
    },
    answer: 21,
    tolerance: 14,
  },
  {
    text: {
      pt: ['Quantos quadradinhos tem um sudoku comum?', 'quadradinhos'],
      en: ['How many small squares are in a standard sudoku?', 'squares'],
      es: ['¿Cuántas casillas tiene un sudoku común?', 'casillas'],
    },
    answer: 81,
    tolerance: 45,
  },
  {
    text: {
      pt: ['Quantas letras tem o alfabeto grego?', 'letras'],
      en: ['How many letters are in the Greek alphabet?', 'letters'],
      es: ['¿Cuántas letras tiene el alfabeto griego?', 'letras'],
    },
    answer: 24,
    tolerance: 12,
  },
  {
    text: {
      pt: ['Quantos jogadores tem um time de rugby union em campo?', 'jogadores'],
      en: ['How many players does a rugby union team have on the field?', 'players'],
      es: ['¿Cuántos jugadores tiene un equipo de rugby union en el campo?', 'jugadores'],
    },
    answer: 15,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantos buracos tem um campo de golfe oficial?', 'buracos'],
      en: ['How many holes does a full golf course have?', 'holes'],
      es: ['¿Cuántos hoyos tiene un campo de golf completo?', 'hoyos'],
    },
    answer: 18,
    tolerance: 10,
  },
  {
    text: {
      pt: ['A quantos metros do gol fica a marca do pênalti?', 'metros'],
      en: ['How many meters from the goal is the soccer penalty spot?', 'meters'],
      es: ['¿A cuántos metros de la portería está el punto de penalti?', 'metros'],
    },
    answer: 11,
    tolerance: 8,
  },
  {
    text: {
      pt: ['Quantas estrelas tem a bandeira da União Europeia?', 'estrelas'],
      en: ['How many stars are on the flag of the European Union?', 'stars'],
      es: ['¿Cuántas estrellas tiene la bandera de la Unión Europea?', 'estrellas'],
    },
    answer: 12,
    tolerance: 9,
  },
  {
    text: {
      pt: ['Quantos países independentes tem a América do Sul?', 'países'],
      en: ['How many independent countries are in South America?', 'countries'],
      es: ['¿Cuántos países independientes tiene América del Sur?', 'países'],
    },
    answer: 12,
    tolerance: 7,
  },
  {
    text: {
      pt: ['Quanto é 25 vezes 25?', ''],
      en: ['What is 25 times 25?', ''],
      es: ['¿Cuánto es 25 por 25?', ''],
    },
    answer: 625,
    tolerance: 300,
  },
  {
    text: {
      pt: ['Quantos números primos existem até 100?', 'números'],
      en: ['How many prime numbers are there up to 100?', 'numbers'],
      es: ['¿Cuántos números primos hay hasta 100?', 'números'],
    },
    answer: 25,
    tolerance: 18,
  },
  {
    text: {
      pt: ['Quantos graus tem a soma dos ângulos internos de um hexágono?', 'graus'],
      en: ['What is the sum of the interior angles of a hexagon?', 'degrees'],
      es: ['¿Cuánto suman los ángulos internos de un hexágono?', 'grados'],
    },
    answer: 720,
    tolerance: 360,
  },
  {
    text: {
      pt: ['Quantos metros tem uma milha, arredondando?', 'metros'],
      en: ['How many meters are in a mile, rounded?', 'meters'],
      es: ['¿Cuántos metros tiene una milla, redondeando?', 'metros'],
    },
    answer: 1609,
    tolerance: 800,
  },
  {
    text: {
      pt: ['Quantos gramas tem uma libra, arredondando?', 'gramas'],
      en: ['How many grams are in a pound, rounded?', 'grams'],
      es: ['¿Cuántos gramos tiene una libra, redondeando?', 'gramos'],
    },
    answer: 454,
    tolerance: 250,
  },
  {
    text: {
      pt: ['Quantos anos Elizabeth II reinou, em anos completos?', 'anos'],
      en: ['How many full years did Elizabeth II reign?', 'years'],
      es: ['¿Cuántos años completos reinó Isabel II?', 'años'],
    },
    answer: 70,
    tolerance: 35,
  },
  {
    text: {
      pt: ['Quantos anos Nelson Mandela ficou preso?', 'anos'],
      en: ['How many years did Nelson Mandela spend in prison?', 'years'],
      es: ['¿Cuántos años estuvo preso Nelson Mandela?', 'años'],
    },
    answer: 27,
    tolerance: 18,
  },
];
