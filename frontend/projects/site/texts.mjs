// Textos do site em cada idioma. `path` é a pasta do idioma e `games`, a dos jogos.
import { en } from '../client/src/i18n/en.ts';
import { es } from '../client/src/i18n/es.ts';
import { pt } from '../client/src/i18n/pt.ts';

export const SITE = {
  pt: {
    app: pt,
    language: 'pt-BR',
    label: 'Português',
    path: '',
    games: 'jogos',
    title: 'Muvuki: jogos de festa grátis na TV e no celular',
    description: (count) =>
      `${count} minigames de festa grátis para jogar com amigos no navegador. Use a TV como painel e os celulares como controle, ou jogue só nos celulares. Sem cadastro e sem instalar nada.`,
    h1: 'Jogos de festa para jogar com os amigos, na TV ou só nos celulares',
    lead: (count) =>
      `${count} minigames grátis, de 1 a 12 pessoas, direto no navegador. Sem cadastro, sem aplicativo e sem controle: cada um usa o próprio celular.`,
    onTv: 'Abrir o painel na TV',
    onPhones: 'Jogar só nos celulares',
    haveCode: 'Já tenho o código de uma sala',
    nav: ['Como funciona', 'Jogos', 'Perguntas'],
    languages: 'Idiomas',
    home: 'Início',
    howTitle: 'Dois jeitos de jogar',
    how: [
      [
        'Com a TV',
        [
          'Abra muvuki.party no navegador da TV, em um monitor ou no computador e crie a sala.',
          'Cada pessoa aponta a câmera do celular para o QR Code e escolhe nome e avatar.',
          'Votem em um jogo. A TV vira o tabuleiro e os celulares, os controles. O que é segredo só aparece no seu celular.',
        ],
      ],
      [
        'Só com celulares',
        [
          'Crie a sala no seu celular, tablet ou computador.',
          'Mande o link para os amigos, na mesma sala ou em outra cidade.',
          'Votem e joguem: cada aparelho mostra o jogo inteiro. Se quiserem, uma TV entra depois com o código.',
        ],
      ],
    ],
    gamesTitle: (count) => `${count} jogos para todo tipo de turma`,
    kinds: {
      party: [
        'Conversa e risada',
        'Desenho, blefe, votação e dedução social. Precisam de pelo menos três pessoas.',
      ],
      coop: ['Cooperativos', 'Todos ganham ou todos perdem. Conversar é a principal habilidade.'],
      teams: ['Em times', 'Dois lados, um placar e muita provocação.'],
      board: [
        'Tabuleiro e cartas',
        'O tabuleiro à vista de todos e a sua mão escondida no celular.',
      ],
      quiz: ['Perguntas e palavras', 'Conhecimento, palpite e raciocínio contra o relógio.'],
      speed: ['Rapidez e reflexo', 'Rodadas curtas que qualquer pessoa entende em segundos.'],
    },
    featuresTitle: 'Feito para a festa andar sozinha',
    features: [
      [
        'Torneio',
        'O Muvuki sorteia uma sequência de jogos, soma os pontos e faz a premiação no fim.',
      ],
      [
        'Times e robôs',
        'Dividam a sala em dois times ou completem o grupo com robôs de três níveis.',
      ],
      [
        'Ninguém fica de fora',
        'Até 12 jogam, e mais 20 assistem e apostam da plateia. Quem cai da internet volta para o mesmo lugar.',
      ],
      [
        'Três idiomas',
        'Português, inglês e espanhol. A sala inteira muda junto, com perguntas e palavras.',
      ],
      ['TVs antigas também', 'Funciona no navegador de TVs a partir de 2020, sem instalar nada.'],
      [
        'Sem dados pessoais',
        'Não pede cadastro, e-mail nem telefone. A sala some quando a festa acaba.',
      ],
    ],
    faqTitle: 'Perguntas frequentes',
    faq: (count) => [
      [
        'O Muvuki é grátis?',
        `Sim. Os ${count} jogos são grátis, sem cadastro, sem anúncios e sem compras.`,
      ],
      [
        'Preciso instalar algum aplicativo?',
        'Não. O Muvuki roda no navegador da TV, do celular, do tablet e do computador.',
      ],
      [
        'Dá para jogar sem TV?',
        'Sim. Crie a sala em um celular e mande o link: cada aparelho mostra o jogo inteiro. Uma TV pode entrar depois com o código da sala.',
      ],
      [
        'Dá para jogar à distância?',
        'Sim. Na sala só de celulares, cada pessoa joga de onde estiver. Para os jogos de conversa, liguem uma chamada de voz junto.',
      ],
      [
        'Quantas pessoas podem jogar?',
        'De 1 a 12 por sala, e mais 20 na plateia. Vários jogos funcionam com uma pessoa só ou contra robôs.',
      ],
      [
        'Como abro o Muvuki na TV?',
        'Abra o navegador da TV e digite muvuki.party. Também funciona em um computador ligado à TV por cabo HDMI.',
      ],
      [
        'Quais jogos servem para muita gente que não se conhece?',
        'Comecem por Quem é mais..., O Que Você Prefere? e Quem Me Conhece?. Depois, Rabisco e Blefe costumam agradar a todos.',
      ],
      [
        'Funciona para crianças?',
        'Os jogos são leves e sem violência. Os de rapidez, memória e desenho são os mais fáceis para quem ainda está aprendendo a ler.',
      ],
    ],
    howToPlay: (name) => `Como jogar ${name}`,
    players: 'Jogadores',
    type: 'Tipo',
    turn: 'Tempo de cada etapa',
    rounds: 'Rodadas',
    where: 'Onde jogar',
    whereValue: 'TV com celulares ou só celulares',
    price: 'Preço',
    free: 'Grátis',
    playersValue: (min) => `${min} a 12`,
    seconds: (value) =>
      value < 60
        ? `${value} segundos`
        : value % 60
          ? `${Math.floor(value / 60)} min ${value % 60} s`
          : `${value / 60} min`,
    adjustable: 'ajustável',
    bots: 'Robôs',
    botsValue: ['Podem completar o grupo', 'Só para pessoas: depende de conversa'],
    gameTitle: (name) => `${name}: jogo grátis para jogar com amigos | Muvuki`,
    related: 'Quem gosta deste também joga',
    all: 'Ver todos os jogos',
    playNow: 'Jogar agora',
    missing: ['Página não encontrada', 'O endereço mudou ou nunca existiu, mas a festa continua.'],
    footer: 'Um projeto da SHYLAND DEV.',
    source: 'Código no GitHub',
    shots: [
      'Sumô na TV: a plataforma com os avatares dos jogadores',
      'Corrida Maluca no celular: a pista e os números para escolher',
      'Labirinto no celular: o mapa e as setas de cada jogador',
    ],
  },
  en: {
    app: en,
    language: 'en',
    label: 'English',
    path: 'en/',
    games: 'games',
    title: 'Muvuki: free party games on your TV and phones',
    description: (count) =>
      `${count} free party minigames to play with friends in the browser. Use the TV as the board and your phones as controllers, or play on phones only. No sign-up, nothing to install.`,
    h1: 'Party games to play with friends, on the TV or just on your phones',
    lead: (count) =>
      `${count} free minigames for 1 to 12 people, right in the browser. No sign-up, no app and no controllers: everyone uses their own phone.`,
    onTv: 'Open the board on a TV',
    onPhones: 'Play on phones only',
    haveCode: 'I already have a room code',
    nav: ['How it works', 'Games', 'Questions'],
    languages: 'Languages',
    home: 'Home',
    howTitle: 'Two ways to play',
    how: [
      [
        'With a TV',
        [
          'Open muvuki.party in the browser of a TV, monitor or computer and create a room.',
          'Everyone points their phone camera at the QR code and picks a name and an avatar.',
          'Vote for a game. The TV becomes the board and the phones become the controllers. Secrets only show up on your own phone.',
        ],
      ],
      [
        'Phones only',
        [
          'Create the room on your phone, tablet or computer.',
          'Send the link to your friends, in the same room or in another city.',
          'Vote and play: every device shows the whole game. If you like, a TV can join later with the code.',
        ],
      ],
    ],
    gamesTitle: (count) => `${count} games for every kind of group`,
    kinds: {
      party: [
        'Talking and laughing',
        'Drawing, bluffing, voting and social deduction. They need at least three people.',
      ],
      coop: ['Co-op', 'Everyone wins or everyone loses. Talking is the main skill.'],
      teams: ['Team games', 'Two sides, one score and plenty of teasing.'],
      board: [
        'Board and card games',
        'The board in plain sight and your hand hidden on your phone.',
      ],
      quiz: ['Trivia and words', 'Knowledge, guesses and logic against the clock.'],
      speed: ['Speed and reflexes', 'Short rounds anyone understands in seconds.'],
    },
    featuresTitle: 'Made to keep the party going',
    features: [
      [
        'Tournament',
        'Muvuki draws a series of games, adds up the points and hands out awards at the end.',
      ],
      [
        'Teams and robots',
        'Split the room into two teams or fill the group with robots of three levels.',
      ],
      [
        'Nobody is left out',
        'Up to 12 play, and 20 more watch and bet from the audience. If your connection drops, your seat is kept.',
      ],
      [
        'Three languages',
        'Portuguese, English and Spanish. The whole room switches together, questions and words included.',
      ],
      ['Older TVs too', 'Works in the browser of TVs from 2020 on, with nothing to install.'],
      [
        'No personal data',
        'No sign-up, e-mail or phone number. The room disappears when the party ends.',
      ],
    ],
    faqTitle: 'Frequently asked questions',
    faq: (count) => [
      [
        'Is Muvuki free?',
        `Yes. All ${count} games are free, with no sign-up, no ads and no purchases.`,
      ],
      [
        'Do I need to install an app?',
        'No. Muvuki runs in the browser of your TV, phone, tablet or computer.',
      ],
      [
        'Can we play without a TV?',
        'Yes. Create the room on a phone and send the link: every device shows the whole game. A TV can join later with the room code.',
      ],
      [
        'Can we play remotely?',
        'Yes. In a phones-only room everyone plays from wherever they are. For the talking games, start a voice call as well.',
      ],
      [
        'How many people can play?',
        'From 1 to 12 per room, plus 20 in the audience. Several games work with one person or against robots.',
      ],
      [
        'How do I open Muvuki on a TV?',
        'Open the TV browser and type muvuki.party. It also works on a computer connected to the TV with an HDMI cable.',
      ],
      [
        'Which games are good icebreakers?',
        'Start with Most Likely To, Would You Rather and the one with questions about each person. After that, drawing and bluffing games please almost everyone.',
      ],
      [
        'Is it suitable for kids?',
        'The games are light and free of violence. The speed, memory and drawing ones are the easiest for those still learning to read.',
      ],
    ],
    howToPlay: (name) => `How to play ${name}`,
    players: 'Players',
    type: 'Type',
    turn: 'Time per step',
    rounds: 'Rounds',
    where: 'Where to play',
    whereValue: 'TV with phones, or phones only',
    price: 'Price',
    free: 'Free',
    playersValue: (min) => `${min} to 12`,
    seconds: (value) =>
      value < 60
        ? `${value} seconds`
        : value % 60
          ? `${Math.floor(value / 60)} min ${value % 60} s`
          : `${value / 60} min`,
    adjustable: 'adjustable',
    bots: 'Robots',
    botsValue: ['Can fill the group', 'People only: it depends on conversation'],
    gameTitle: (name) => `${name}: free game to play with friends | Muvuki`,
    related: 'If you like this one, try',
    all: 'See all games',
    playNow: 'Play now',
    missing: ['Page not found', 'This address changed or never existed, but the party goes on.'],
    footer: 'A SHYLAND DEV project.',
    source: 'Code on GitHub',
    shots: [
      'Sumo on the TV: the platform with the players’ avatars',
      'The board race on a phone: the track and the numbers to pick',
      'The maze on a phone: the map and each player’s arrows',
    ],
  },
  es: {
    app: es,
    language: 'es',
    label: 'Español',
    path: 'es/',
    games: 'juegos',
    title: 'Muvuki: juegos de fiesta gratis en la TV y el celular',
    description: (count) =>
      `${count} minijuegos de fiesta gratis para jugar con amigos en el navegador. Usa la TV como tablero y los celulares como control, o juega solo con celulares. Sin registro y sin instalar nada.`,
    h1: 'Juegos de fiesta para jugar con amigos, en la TV o solo con celulares',
    lead: (count) =>
      `${count} minijuegos gratis, de 1 a 12 personas, directo en el navegador. Sin registro, sin aplicación y sin mandos: cada uno usa su propio celular.`,
    onTv: 'Abrir el tablero en la TV',
    onPhones: 'Jugar solo con celulares',
    haveCode: 'Ya tengo el código de una sala',
    nav: ['Cómo funciona', 'Juegos', 'Preguntas'],
    languages: 'Idiomas',
    home: 'Inicio',
    howTitle: 'Dos formas de jugar',
    how: [
      [
        'Con la TV',
        [
          'Abre muvuki.party en el navegador de la TV, de un monitor o de la computadora y crea la sala.',
          'Cada persona apunta la cámara del celular al código QR y elige nombre y avatar.',
          'Voten por un juego. La TV se vuelve el tablero y los celulares, los controles. Lo secreto solo aparece en tu celular.',
        ],
      ],
      [
        'Solo con celulares',
        [
          'Crea la sala en tu celular, tableta o computadora.',
          'Manda el enlace a tus amigos, en la misma sala o en otra ciudad.',
          'Voten y jueguen: cada aparato muestra el juego completo. Si quieren, una TV puede entrar después con el código.',
        ],
      ],
    ],
    gamesTitle: (count) => `${count} juegos para todo tipo de grupo`,
    kinds: {
      party: [
        'Conversación y risas',
        'Dibujo, mentiras, votaciones y deducción social. Necesitan al menos tres personas.',
      ],
      coop: ['Cooperativos', 'Todos ganan o todos pierden. Conversar es la habilidad principal.'],
      teams: ['Por equipos', 'Dos lados, un marcador y muchas bromas.'],
      board: ['Tablero y cartas', 'El tablero a la vista de todos y tu mano oculta en el celular.'],
      quiz: ['Preguntas y palabras', 'Conocimiento, intuición y lógica contra el reloj.'],
      speed: ['Rapidez y reflejos', 'Rondas cortas que cualquiera entiende en segundos.'],
    },
    featuresTitle: 'Hecho para que la fiesta no pare',
    features: [
      ['Torneo', 'Muvuki sortea una serie de juegos, suma los puntos y entrega premios al final.'],
      [
        'Equipos y robots',
        'Dividan la sala en dos equipos o completen el grupo con robots de tres niveles.',
      ],
      [
        'Nadie se queda fuera',
        'Juegan hasta 12, y 20 más miran y apuestan desde el público. Si se cae tu conexión, tu lugar se guarda.',
      ],
      [
        'Tres idiomas',
        'Portugués, inglés y español. Toda la sala cambia junta, con preguntas y palabras.',
      ],
      ['También en TV antiguas', 'Funciona en el navegador de TV desde 2020, sin instalar nada.'],
      [
        'Sin datos personales',
        'No pide registro, correo ni teléfono. La sala desaparece cuando termina la fiesta.',
      ],
    ],
    faqTitle: 'Preguntas frecuentes',
    faq: (count) => [
      [
        '¿Muvuki es gratis?',
        `Sí. Los ${count} juegos son gratis, sin registro, sin anuncios y sin compras.`,
      ],
      [
        '¿Tengo que instalar una aplicación?',
        'No. Muvuki funciona en el navegador de la TV, del celular, de la tableta y de la computadora.',
      ],
      [
        '¿Se puede jugar sin TV?',
        'Sí. Crea la sala en un celular y manda el enlace: cada aparato muestra el juego completo. Una TV puede entrar después con el código de la sala.',
      ],
      [
        '¿Se puede jugar a distancia?',
        'Sí. En la sala solo de celulares cada persona juega desde donde esté. Para los juegos de conversación, hagan también una llamada de voz.',
      ],
      [
        '¿Cuántas personas pueden jugar?',
        'De 1 a 12 por sala, y 20 más en el público. Varios juegos funcionan con una sola persona o contra robots.',
      ],
      [
        '¿Cómo abro Muvuki en la TV?',
        'Abre el navegador de la TV y escribe muvuki.party. También funciona en una computadora conectada a la TV por HDMI.',
      ],
      [
        '¿Qué juegos sirven para romper el hielo?',
        'Empiecen por los de votar quién es más probable, elegir entre dos opciones y preguntas sobre cada persona. Después, dibujar y mentir suelen gustar a todos.',
      ],
      [
        '¿Es apto para niños?',
        'Los juegos son ligeros y sin violencia. Los de rapidez, memoria y dibujo son los más fáciles para quienes aún están aprendiendo a leer.',
      ],
    ],
    howToPlay: (name) => `Cómo jugar ${name}`,
    players: 'Jugadores',
    type: 'Tipo',
    turn: 'Tiempo de cada etapa',
    rounds: 'Rondas',
    where: 'Dónde jugar',
    whereValue: 'TV con celulares o solo celulares',
    price: 'Precio',
    free: 'Gratis',
    playersValue: (min) => `${min} a 12`,
    seconds: (value) =>
      value < 60
        ? `${value} segundos`
        : value % 60
          ? `${Math.floor(value / 60)} min ${value % 60} s`
          : `${value / 60} min`,
    adjustable: 'ajustable',
    bots: 'Robots',
    botsValue: ['Pueden completar el grupo', 'Solo para personas: depende de la conversación'],
    gameTitle: (name) => `${name}: juego gratis para jugar con amigos | Muvuki`,
    related: 'Si te gusta este, prueba',
    all: 'Ver todos los juegos',
    playNow: 'Jugar ahora',
    missing: ['Página no encontrada', 'La dirección cambió o nunca existió, pero la fiesta sigue.'],
    footer: 'Un proyecto de SHYLAND DEV.',
    source: 'Código en GitHub',
    shots: [
      'Sumo en la TV: la plataforma con los avatares de los jugadores',
      'La carrera en el celular: la pista y los números para elegir',
      'El laberinto en el celular: el mapa y las flechas de cada jugador',
    ],
  },
};
