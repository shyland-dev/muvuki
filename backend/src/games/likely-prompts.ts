import type { Localized } from '@muvuki/shared';

/** Completa "Quem é mais provável de...". Só brincadeiras leves: nada sobre corpo, dinheiro ou intimidade. */
export const LIKELY_PROMPTS: readonly Localized<string>[] = [
  {
    pt: 'dormir no meio do filme',
    en: 'fall asleep in the middle of the movie',
    es: 'se duerma en mitad de la película',
  },
  {
    pt: 'chegar atrasado no próprio aniversário',
    en: 'be late to their own birthday party',
    es: 'llegue tarde a su propio cumpleaños',
  },
  {
    pt: 'virar famoso sem querer',
    en: 'become famous by accident',
    es: 'se haga famoso sin querer',
  },
  {
    pt: 'sobreviver a um apocalipse zumbi',
    en: 'survive a zombie apocalypse',
    es: 'sobreviva a un apocalipsis zombi',
  },
  {
    pt: 'ser o primeiro a cair em um apocalipse zumbi',
    en: 'be the first to go in a zombie apocalypse',
    es: 'caiga primero en un apocalipsis zombi',
  },
  {
    pt: 'rir em uma hora séria',
    en: 'laugh at a serious moment',
    es: 'se ría en un momento serio',
  },
  {
    pt: 'se perder mesmo usando GPS',
    en: 'get lost even with GPS',
    es: 'se pierda incluso con GPS',
  },
  {
    pt: 'mandar mensagem para a pessoa errada',
    en: 'text the wrong person',
    es: 'mande un mensaje a la persona equivocada',
  },
  { pt: 'adotar dez cachorros', en: 'adopt ten dogs', es: 'adopte diez perros' },
  {
    pt: 'esquecer onde estacionou o carro',
    en: 'forget where they parked the car',
    es: 'olvide dónde estacionó el auto',
  },
  { pt: 'ganhar um reality show', en: 'win a reality show', es: 'gane un reality show' },
  {
    pt: 'ser eliminado primeiro de um reality show',
    en: 'be voted off a reality show first',
    es: 'salga primero de un reality show',
  },
  {
    pt: 'comer a última fatia sem avisar',
    en: 'eat the last slice without telling anyone',
    es: 'se coma la última porción sin avisar',
  },
  {
    pt: 'chorar em um desenho animado',
    en: 'cry at a cartoon',
    es: 'llore con unos dibujos animados',
  },
  { pt: 'falar com as plantas', en: 'talk to their plants', es: 'hable con las plantas' },
  {
    pt: 'inventar uma palavra e jurar que existe',
    en: 'make up a word and swear it exists',
    es: 'invente una palabra y jure que existe',
  },
  {
    pt: 'derrubar o celular na privada',
    en: 'drop their phone in the toilet',
    es: 'tire el celular al inodoro',
  },
  {
    pt: 'saber a letra de todas as músicas',
    en: 'know the lyrics to every song',
    es: 'sepa la letra de todas las canciones',
  },
  {
    pt: 'cantar a letra errada com confiança',
    en: 'sing the wrong lyrics with confidence',
    es: 'cante mal la letra con total confianza',
  },
  { pt: 'morar em outro país', en: 'move to another country', es: 'se mude a otro país' },
  {
    pt: 'montar um móvel e sobrar peça',
    en: 'assemble furniture and have parts left over',
    es: 'arme un mueble y le sobren piezas',
  },
  {
    pt: 'levar mala enorme para passar um dia fora',
    en: 'pack a huge suitcase for a day trip',
    es: 'lleve una maleta enorme para un solo día',
  },
  {
    pt: 'ficar acordado até de manhã jogando',
    en: 'stay up until morning playing games',
    es: 'se quede jugando hasta la mañana',
  },
  {
    pt: 'responder uma mensagem três dias depois',
    en: 'reply to a message three days later',
    es: 'responda un mensaje tres días después',
  },
  {
    pt: 'fazer amizade na fila do mercado',
    en: 'make friends in the supermarket line',
    es: 'haga amigos en la fila del supermercado',
  },
  {
    pt: 'virar o próximo grande chef',
    en: 'become the next great chef',
    es: 'sea el próximo gran chef',
  },
  {
    pt: 'queimar até miojo',
    en: 'burn instant noodles',
    es: 'queme hasta los fideos instantáneos',
  },
  {
    pt: 'acreditar em uma notícia inventada',
    en: 'believe a made-up news story',
    es: 'se crea una noticia inventada',
  },
  {
    pt: 'contar o final do filme sem querer',
    en: 'spoil the ending of a movie by accident',
    es: 'cuente el final de la película sin querer',
  },
  { pt: 'dançar sem música', en: 'dance without music', es: 'baile sin música' },
  { pt: 'ter medo de barata', en: 'be afraid of cockroaches', es: 'tenga miedo a las cucarachas' },
  {
    pt: 'dar nome para um eletrodoméstico',
    en: 'give a name to a home appliance',
    es: 'le ponga nombre a un electrodoméstico',
  },
  {
    pt: 'esquecer o que ia falar',
    en: 'forget what they were about to say',
    es: 'olvide lo que iba a decir',
  },
  {
    pt: 'comprar algo que nunca vai usar',
    en: 'buy something they will never use',
    es: 'compre algo que nunca va a usar',
  },
  {
    pt: 'ganhar uma discussão só pela insistência',
    en: 'win an argument through sheer stubbornness',
    es: 'gane una discusión por pura insistencia',
  },
  { pt: 'tropeçar no nada', en: 'trip over nothing', es: 'se tropiece con nada' },
  { pt: 'virar presidente', en: 'become president', es: 'llegue a la presidencia' },
  { pt: 'fugir com o circo', en: 'run away with the circus', es: 'se escape con el circo' },
  {
    pt: 'colocar o despertador e não acordar',
    en: 'set an alarm and sleep through it',
    es: 'ponga la alarma y no se despierte',
  },
  {
    pt: 'começar uma dieta na segunda e desistir na terça',
    en: 'start a diet on Monday and quit on Tuesday',
    es: 'empiece una dieta el lunes y la deje el martes',
  },
  {
    pt: 'esquecer o aniversário de alguém',
    en: "forget someone's birthday",
    es: 'olvide el cumpleaños de alguien',
  },
  {
    pt: 'conversar com o motorista a viagem inteira',
    en: 'chat with the driver the whole ride',
    es: 'charle con el conductor todo el viaje',
  },
  {
    pt: 'pedir o mesmo prato em todo restaurante',
    en: 'order the same dish at every restaurant',
    es: 'pida el mismo plato en todos los restaurantes',
  },
  {
    pt: 'gritar em um filme de terror',
    en: 'scream at a horror movie',
    es: 'grite en una película de terror',
  },
  {
    pt: 'cair da cadeira de tanto rir',
    en: 'fall off the chair laughing',
    es: 'se caiga de la silla de la risa',
  },
  {
    pt: 'fazer uma festa surpresa',
    en: 'throw a surprise party',
    es: 'organice una fiesta sorpresa',
  },
  {
    pt: 'estragar uma festa surpresa',
    en: 'ruin a surprise party',
    es: 'arruine una fiesta sorpresa',
  },
  {
    pt: 'trapacear no jogo de tabuleiro',
    en: 'cheat at a board game',
    es: 'haga trampa en un juego de mesa',
  },
  {
    pt: 'ficar bravo por perder um jogo',
    en: 'get mad about losing a game',
    es: 'se enoje por perder un juego',
  },
  { pt: 'ler o manual inteiro', en: 'read the whole manual', es: 'lea el manual completo' },
  {
    pt: 'ter 40 abas abertas no navegador',
    en: 'have 40 browser tabs open',
    es: 'tenga 40 pestañas abiertas en el navegador',
  },
  {
    pt: 'deixar o celular chegar a 1%',
    en: 'let their phone drop to 1%',
    es: 'deje que el celular llegue al 1%',
  },
  {
    pt: 'levar comida escondida para o cinema',
    en: 'sneak food into the movies',
    es: 'meta comida a escondidas en el cine',
  },
  {
    pt: 'tirar cem fotos para postar uma',
    en: 'take a hundred photos to post one',
    es: 'tome cien fotos para publicar una',
  },
  { pt: 'viajar sem planejar nada', en: 'travel without any plans', es: 'viaje sin planear nada' },
  {
    pt: 'fazer planilha para as férias',
    en: 'make a spreadsheet for a vacation',
    es: 'haga una hoja de cálculo para las vacaciones',
  },
  {
    pt: 'virar detetive nas redes sociais',
    en: 'turn detective on social media',
    es: 'se vuelva detective en redes sociales',
  },
  {
    pt: 'cantar no chuveiro como se fosse show',
    en: "sing in the shower like it's a concert",
    es: 'cante en la ducha como en un concierto',
  },
  {
    pt: 'aprender uma língua nova sozinho',
    en: 'learn a new language alone',
    es: 'aprenda un idioma nuevo por su cuenta',
  },
  { pt: 'escrever um livro', en: 'write a book', es: 'escriba un libro' },
  {
    pt: 'ganhar um prêmio e esquecer o discurso',
    en: 'win an award and forget the speech',
    es: 'gane un premio y olvide el discurso',
  },
  { pt: 'falar dormindo', en: 'talk in their sleep', es: 'hable dormido' },
  {
    pt: 'acampar e voltar na primeira noite',
    en: 'go camping and leave the first night',
    es: 'se vaya de campamento y vuelva la primera noche',
  },
  {
    pt: 'perder os óculos que estão na cabeça',
    en: 'lose the glasses on top of their head',
    es: 'pierda los lentes que lleva en la cabeza',
  },
  {
    pt: 'sair de casa com a roupa do avesso',
    en: 'leave home with clothes inside out',
    es: 'salga de casa con la ropa al revés',
  },
  {
    pt: 'fazer amizade com um alienígena',
    en: 'befriend an alien',
    es: 'se haga amigo de un extraterrestre',
  },
  {
    pt: 'construir uma casa na árvore',
    en: 'build a tree house',
    es: 'construya una casa en el árbol',
  },
  {
    pt: 'sobreviver em uma ilha deserta',
    en: 'survive on a desert island',
    es: 'sobreviva en una isla desierta',
  },
  {
    pt: 'dizer "cheguei" sem ter saído de casa',
    en: 'say "I\'m here" before leaving home',
    es: 'diga "ya llegué" sin haber salido de casa',
  },
  {
    pt: 'rir da própria piada antes do final',
    en: 'laugh at their own joke before the end',
    es: 'se ría de su propio chiste antes del final',
  },
  {
    pt: 'imitar a voz de todo mundo',
    en: 'do impressions of everybody',
    es: 'imite la voz de todos',
  },
  {
    pt: 'transformar qualquer assunto em comida',
    en: 'turn any subject into food',
    es: 'convierta cualquier tema en comida',
  },
];
