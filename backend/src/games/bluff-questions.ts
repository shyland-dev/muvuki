import type { Localized } from '@muvuki/shared';

/** Frase a completar, a verdade e duas mentiras de reserva. Respostas curtas e sem ponto final. */
export type BluffQuestion = readonly [string, string, string, string];

export const BLUFF_QUESTIONS: readonly Localized<BluffQuestion>[] = [
  {
    pt: [
      'Parte das cinzas do criador da embalagem da Pringles foi enterrada em...',
      'uma lata de Pringles',
      'um pote de biscoito',
      'uma garrafa de vinho',
    ],
    en: [
      'Some of the ashes of the man who designed the Pringles can were buried in...',
      'a Pringles can',
      'a cookie jar',
      'a wine bottle',
    ],
    es: [
      'Parte de las cenizas del creador del envase de Pringles fue enterrada en...',
      'una lata de Pringles',
      'un frasco de galletas',
      'una botella de vino',
    ],
  },
  {
    pt: ['O medo de palhaços se chama...', 'coulrofobia', 'circofobia', 'narizofobia'],
    en: ['The fear of clowns is called...', 'coulrophobia', 'circophobia', 'jesterphobia'],
    es: ['El miedo a los payasos se llama...', 'coulrofobia', 'circofobia', 'narizofobia'],
  },
  {
    pt: ['Em inglês, um grupo de corvos é chamado de...', 'assassinato', 'tempestade', 'funeral'],
    en: ['A group of crows is called a...', 'murder', 'thunder', 'funeral'],
    es: ['En inglés, un grupo de cuervos se llama...', 'asesinato', 'tormenta', 'funeral'],
  },
  {
    pt: ['O cocô do vombate tem formato de...', 'cubo', 'estrela', 'moeda'],
    en: ['Wombat poop is shaped like a...', 'cube', 'star', 'coin'],
    es: ['La caca del wombat tiene forma de...', 'cubo', 'estrella', 'moneda'],
  },
  {
    pt: [
      'Em 1932, o exército da Austrália fez uma "guerra" contra...',
      'emus',
      'coelhos',
      'cangurus',
    ],
    en: ['In 1932, the Australian army fought a "war" against...', 'emus', 'rabbits', 'kangaroos'],
    es: [
      'En 1932, el ejército de Australia hizo una "guerra" contra...',
      'emúes',
      'conejos',
      'canguros',
    ],
  },
  {
    pt: ['Por volta de 1830, o ketchup era vendido como...', 'remédio', 'tinta', 'perfume'],
    en: ['Around the 1830s, ketchup was sold as...', 'medicine', 'paint', 'perfume'],
    es: ['Hacia 1830, el kétchup se vendía como...', 'medicina', 'pintura', 'perfume'],
  },
  {
    pt: [
      'O primeiro produto vendido com código de barras foi um pacote de...',
      'chiclete',
      'arroz',
      'pilhas',
    ],
    en: [
      'The first product sold with a barcode was a pack of...',
      'chewing gum',
      'rice',
      'batteries',
    ],
    es: [
      'El primer producto vendido con código de barras fue un paquete de...',
      'chicle',
      'arroz',
      'pilas',
    ],
  },
  {
    pt: ['Antes de se chamar Google, o buscador se chamava...', 'BackRub', 'WebFinder', 'Searchy'],
    en: [
      'Before it was called Google, the search engine was named...',
      'BackRub',
      'WebFinder',
      'Searchy',
    ],
    es: ['Antes de llamarse Google, el buscador se llamaba...', 'BackRub', 'WebFinder', 'Searchy'],
  },
  {
    pt: ['Uma barata pode viver mais de uma semana sem...', 'a cabeça', 'as patas', 'dormir'],
    en: ['A cockroach can live for over a week without its...', 'head', 'legs', 'shell'],
    es: ['Una cucaracha puede vivir más de una semana sin...', 'la cabeza', 'las patas', 'dormir'],
  },
  {
    pt: [
      'Para não se separarem, lontras-marinhas às vezes dormem...',
      'de mãos dadas',
      'uma em cima da outra',
      'mordendo o rabo da outra',
    ],
    en: [
      'To avoid drifting apart, sea otters sometimes sleep...',
      'holding hands',
      'on top of each other',
      "biting each other's tails",
    ],
    es: [
      'Para no separarse, las nutrias marinas a veces duermen...',
      'tomadas de la mano',
      'una encima de otra',
      'mordiéndose la cola',
    ],
  },
  {
    pt: [
      'Astronautas contam que o espaço tem cheiro de...',
      'carne grelhada',
      'chuva',
      'plástico novo',
    ],
    en: ['Astronauts say that space smells like...', 'seared steak', 'rain', 'new plastic'],
    es: [
      'Los astronautas cuentan que el espacio huele a...',
      'carne asada',
      'lluvia',
      'plástico nuevo',
    ],
  },
  {
    pt: [
      'Antes da borracha, apagava-se o lápis com...',
      'miolo de pão',
      'casca de laranja',
      'cera de vela',
    ],
    en: [
      'Before rubber erasers, people erased pencil marks with...',
      'bread',
      'orange peel',
      'candle wax',
    ],
    es: [
      'Antes de la goma, el lápiz se borraba con...',
      'miga de pan',
      'cáscara de naranja',
      'cera de vela',
    ],
  },
  {
    pt: ['Na Suíça, é proibido ter apenas um...', 'porquinho-da-índia', 'relógio', 'sapato'],
    en: ['In Switzerland, it is illegal to own just one...', 'guinea pig', 'watch', 'shoe'],
    es: ['En Suiza está prohibido tener solo un...', 'conejillo de Indias', 'reloj', 'zapato'],
  },
  {
    pt: ['As primeiras cestas de basquete eram cestas de...', 'pêssego', 'pão', 'roupa suja'],
    en: ['The first basketball hoops were baskets for...', 'peaches', 'bread', 'dirty laundry'],
    es: ['Las primeras canastas de baloncesto eran cestas de...', 'duraznos', 'pan', 'ropa sucia'],
  },
  {
    pt: [
      'As impressões digitais mais parecidas com as humanas são as do...',
      'coala',
      'guaxinim',
      'lêmure',
    ],
    en: [
      'The fingerprints that could be mistaken for human ones belong to the...',
      'koala',
      'raccoon',
      'lemur',
    ],
    es: [
      'Las huellas dactilares más fáciles de confundir con las humanas son las del...',
      'koala',
      'mapache',
      'lémur',
    ],
  },
  {
    pt: [
      'O logotipo do pirulito Chupa Chups foi desenhado por...',
      'Salvador Dalí',
      'Pablo Picasso',
      'Walt Disney',
    ],
    en: [
      'The Chupa Chups lollipop logo was designed by...',
      'Salvador Dalí',
      'Pablo Picasso',
      'Walt Disney',
    ],
    es: [
      'El logotipo de Chupa Chups fue diseñado por...',
      'Salvador Dalí',
      'Pablo Picasso',
      'Walt Disney',
    ],
  },
  {
    pt: ['Os romanos antigos lavavam roupa com...', 'urina', 'vinho', 'leite'],
    en: ['Ancient Romans washed their clothes with...', 'urine', 'wine', 'milk'],
    es: ['Los antiguos romanos lavaban la ropa con...', 'orina', 'vino', 'leche'],
  },
  {
    pt: ['Os flamingos nascem com penas de cor...', 'cinza', 'azul', 'preta'],
    en: ['Flamingos are born with feathers that are...', 'gray', 'blue', 'black'],
    es: ['Los flamencos nacen con plumas de color...', 'gris', 'azul', 'negro'],
  },
  {
    pt: [
      'A cidade americana de Boring ("chata") tem parceria com a vila escocesa de...',
      'Dull',
      'Sleepy',
      'Snooze',
    ],
    en: [
      'The American town of Boring is paired with the Scottish village of...',
      'Dull',
      'Sleepy',
      'Snooze',
    ],
    es: [
      'El pueblo estadounidense de Boring ("aburrido") está hermanado con el pueblo escocés de...',
      'Dull',
      'Sleepy',
      'Snooze',
    ],
  },
  {
    pt: [
      'Na Finlândia há um campeonato mundial de corrida carregando...',
      'a esposa',
      'a sogra',
      'uma geladeira',
    ],
    en: [
      'Finland hosts a world championship of running while carrying...',
      'your wife',
      'your mother-in-law',
      'a refrigerator',
    ],
    es: [
      'En Finlandia hay un campeonato mundial de carrera cargando...',
      'a la esposa',
      'a la suegra',
      'un refrigerador',
    ],
  },
  {
    pt: ['O sangue do polvo é da cor...', 'azul', 'verde', 'amarela'],
    en: ['The color of octopus blood is...', 'blue', 'green', 'yellow'],
    es: ['La sangre del pulpo es de color...', 'azul', 'verde', 'amarillo'],
  },
  {
    pt: ['O inventor Nikola Tesla dizia amar uma...', 'pomba', 'lâmpada', 'estátua'],
    en: ['The inventor Nikola Tesla said he loved a...', 'pigeon', 'light bulb', 'statue'],
    es: ['El inventor Nikola Tesla decía que amaba a una...', 'paloma', 'bombilla', 'estatua'],
  },
  {
    pt: [
      'Em 2008, a Noruega deu o título de cavaleiro a um...',
      'pinguim',
      'cachorro',
      'boneco de neve',
    ],
    en: ['In 2008, Norway gave a knighthood to a...', 'penguin', 'dog', 'snowman'],
    es: ['En 2008, Noruega nombró caballero a un...', 'pingüino', 'perro', 'muñeco de nieve'],
  },
  {
    pt: [
      'Estudos indicam que vacas ficam mais calmas perto da...',
      'melhor amiga',
      'própria sombra',
      'televisão',
    ],
    en: [
      'Studies suggest cows are calmer when they are near their...',
      'best friend',
      'own shadow',
      'television',
    ],
    es: [
      'Estudios indican que las vacas están más tranquilas cerca de su...',
      'mejor amiga',
      'propia sombra',
      'televisor',
    ],
  },
  {
    pt: [
      'Quando foi fundada, em 1889, a Nintendo vendia...',
      'cartas de baralho',
      'guarda-chuvas',
      'brinquedos de madeira',
    ],
    en: [
      'When it was founded in 1889, Nintendo sold...',
      'playing cards',
      'umbrellas',
      'wooden toys',
    ],
    es: [
      'Cuando se fundó, en 1889, Nintendo vendía...',
      'naipes',
      'paraguas',
      'juguetes de madera',
    ],
  },
  {
    pt: [
      'Antes dos carros esportivos, Ferruccio Lamborghini fabricava...',
      'tratores',
      'bicicletas',
      'geladeiras',
    ],
    en: [
      'Before sports cars, Ferruccio Lamborghini made...',
      'tractors',
      'bicycles',
      'refrigerators',
    ],
    es: [
      'Antes de los autos deportivos, Ferruccio Lamborghini fabricaba...',
      'tractores',
      'bicicletas',
      'refrigeradores',
    ],
  },
  {
    pt: [
      'O plástico-bolha foi inventado para ser...',
      'papel de parede',
      'colchão',
      'capa de chuva',
    ],
    en: ['Bubble wrap was invented to be...', 'wallpaper', 'a mattress', 'a raincoat'],
    es: ['El plástico de burbujas se inventó para ser...', 'papel tapiz', 'colchón', 'impermeable'],
  },
  {
    pt: [
      'A ideia do micro-ondas surgiu quando algo derreteu no bolso de um engenheiro. Era...',
      'um chocolate',
      'um sabonete',
      'uma vela',
    ],
    en: [
      "The idea for the microwave came when something melted in an engineer's pocket. It was...",
      'a chocolate bar',
      'a bar of soap',
      'a candle',
    ],
    es: [
      'La idea del microondas surgió cuando algo se derritió en el bolsillo de un ingeniero. Era...',
      'un chocolate',
      'un jabón',
      'una vela',
    ],
  },
];
