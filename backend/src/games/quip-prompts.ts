import type { Localized } from '@muvuki/shared';

/** Começos de piada do Frase Premiada. Novos entram sempre no fim: a sala guarda pela posição os que já viu. */
export const QUIP_PROMPTS: readonly Localized<string>[] = [
  [
    'O pior nome para um restaurante',
    'The worst name for a restaurant',
    'El peor nombre para un restaurante',
  ],
  [
    'O que o cachorro pensa quando você sai de casa',
    'What your dog thinks when you leave the house',
    'Lo que piensa el perro cuando sales de casa',
  ],
  [
    'Uma desculpa ruim para chegar atrasado',
    'A terrible excuse for being late',
    'Una pésima excusa para llegar tarde',
  ],
  [
    'O que não dizer em um primeiro encontro',
    'What not to say on a first date',
    'Lo que no hay que decir en una primera cita',
  ],
  [
    'Um superpoder completamente inútil',
    'A completely useless superpower',
    'Un superpoder completamente inútil',
  ],
  [
    'O título do filme da sua vida',
    'The title of the movie about your life',
    'El título de la película de tu vida',
  ],
  [
    'O que está escrito no manual dos avós',
    'What the grandparents’ manual says',
    'Lo que dice el manual de los abuelos',
  ],
  [
    'O pior presente de amigo secreto',
    'The worst Secret Santa gift',
    'El peor regalo del amigo invisible',
  ],
  [
    'O que os alienígenas acharam da Terra',
    'What the aliens thought of Earth',
    'Lo que los extraterrestres pensaron de la Tierra',
  ],
  [
    'Um sabor de sorvete que ninguém pediu',
    'An ice cream flavor nobody asked for',
    'Un sabor de helado que nadie pidió',
  ],
  [
    'A última coisa que você quer ouvir do piloto',
    'The last thing you want to hear from the pilot',
    'Lo último que quieres oír del piloto',
  ],
  [
    'O que realmente acontece na geladeira à noite',
    'What really happens in the fridge at night',
    'Lo que de verdad pasa en la nevera de noche',
  ],
  [
    'Uma regra estranha para um hotel',
    'A strange rule for a hotel',
    'Una regla rara para un hotel',
  ],
  [
    'O segredo para uma vida longa, segundo um gato',
    'The secret to a long life, according to a cat',
    'El secreto de una vida larga, según un gato',
  ],
  [
    'O que gritar ao pular de paraquedas',
    'What to yell while skydiving',
    'Qué gritar al saltar en paracaídas',
  ],
  [
    'Um esporte que deveria estar nas Olimpíadas',
    'A sport that should be in the Olympics',
    'Un deporte que debería estar en los Juegos Olímpicos',
  ],
  [
    'A primeira lei de um país governado por crianças',
    'The first law in a country run by kids',
    'La primera ley de un país gobernado por niños',
  ],
  [
    'O que o robô aspirador fala de você',
    'What the robot vacuum says about you',
    'Lo que la aspiradora robot dice de ti',
  ],
  [
    'Uma mensagem ruim para um biscoito da sorte',
    'A bad message for a fortune cookie',
    'Un mal mensaje para una galleta de la fortuna',
  ],
  [
    'O nome de uma banda formada por contadores',
    'The name of a band made up of accountants',
    'El nombre de una banda formada por contadores',
  ],
  [
    'O que está atrás da porta trancada do escritório',
    'What is behind the locked door at the office',
    'Lo que hay tras la puerta cerrada de la oficina',
  ],
  [
    'Algo que não se deve levar para um acampamento',
    'Something you should not bring camping',
    'Algo que no se debe llevar a un campamento',
  ],
  [
    'O pior slogan para uma companhia aérea',
    'The worst slogan for an airline',
    'El peor eslogan para una aerolínea',
  ],
  [
    'O que o Papai Noel faz em janeiro',
    'What Santa does in January',
    'Lo que hace Papá Noel en enero',
  ],
  [
    'Um novo feriado e o motivo dele',
    'A new holiday and the reason for it',
    'Un nuevo día festivo y su motivo',
  ],
  [
    'O que dizer quando esquecem o seu nome',
    'What to say when someone forgets your name',
    'Qué decir cuando olvidan tu nombre',
  ],
  [
    'Um aplicativo que ninguém baixaria',
    'An app nobody would download',
    'Una aplicación que nadie descargaría',
  ],
  [
    'A verdadeira razão do fim dos dinossauros',
    'The real reason the dinosaurs died out',
    'La verdadera razón del fin de los dinosaurios',
  ],
  [
    'O que falta no jantar de família',
    'What family dinner is missing',
    'Lo que le falta a la cena familiar',
  ],
  [
    'Uma placa que ninguém quer ver na estrada',
    'A sign nobody wants to see on the road',
    'Un cartel que nadie quiere ver en la carretera',
  ],
  [
    'O conselho de um pirata aposentado',
    'Advice from a retired pirate',
    'El consejo de un pirata jubilado',
  ],
  [
    'O que você faria com um milhão de patinhos',
    'What you would do with a million ducklings',
    'Lo que harías con un millón de patitos',
  ],
  [
    'O pior lugar para o celular tocar',
    'The worst place for your phone to ring',
    'El peor lugar para que suene el celular',
  ],
  [
    'O nome de um perfume com cheiro de segunda-feira',
    'The name of a perfume that smells like Monday',
    'El nombre de un perfume con olor a lunes',
  ],
  [
    'O que a sua planta diria se falasse',
    'What your houseplant would say if it could talk',
    'Lo que diría tu planta si hablara',
  ],
  [
    'Um prêmio que você ganharia com certeza',
    'An award you would definitely win',
    'Un premio que ganarías seguro',
  ],
  [
    'O que não colocar no currículo',
    'What not to put on your résumé',
    'Lo que no hay que poner en el currículum',
  ],
  [
    'A pergunta mais estranha para um garçom',
    'The strangest question to ask a waiter',
    'La pregunta más rara para un mesero',
  ],
  [
    'Uma lembrancinha de férias muito errada',
    'A very wrong vacation souvenir',
    'Un recuerdo de vacaciones muy equivocado',
  ],
  [
    'O que o fantasma da casa mais reclama',
    'What the house ghost complains about most',
    'De lo que más se queja el fantasma de la casa',
  ],
].map(([pt, en, es]) => ({ pt: pt!, en: en!, es: es! }));
