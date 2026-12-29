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
    changelog: {
      path: 'novidades',
      title: 'Novidades',
      description: 'O que mudou em cada versão do Muvuki: jogos novos, melhorias e correções.',
      lead: 'O que mudou em cada versão, da mais nova para a mais antiga. As mesmas notas saem no',
    },
    title: 'Muvuki: jogos de festa grátis para jogar com amigos',
    description: (count) =>
      `${count} minigames de festa grátis para jogar com amigos no navegador. Use uma tela grande como painel (TV, monitor ou computador) e os aparelhos de cada um como controle, ou jogue só neles. Sem cadastro e sem instalar nada.`,
    h1: 'Jogos de festa para jogar com os amigos, na tela grande ou só nos aparelhos de cada um',
    lead: (count) =>
      `${count} minigames grátis, de 1 a 12 pessoas, direto no navegador. Sem cadastro, sem aplicativo e sem controle: cada um usa o próprio aparelho.`,
    onPanel: 'Abrir o painel nesta tela',
    withoutPanel: 'Jogar sem painel',
    nav: ['Como funciona', 'Jogos', 'Perguntas'],
    languages: 'Idiomas',
    home: 'Início',
    howTitle: 'Dois jeitos de jogar',
    how: [
      [
        'Com uma tela grande',
        [
          'Abra muvuki.party em uma TV, um monitor, um projetor ou um computador e crie a sala no painel.',
          'Cada pessoa aponta a câmera do aparelho para o QR Code e escolhe nome e avatar.',
          'Votem em um jogo. A tela grande vira o tabuleiro e os aparelhos, os controles. O que é segredo só aparece no seu aparelho.',
        ],
      ],
      [
        'Sem painel',
        [
          'Crie a sala no seu aparelho.',
          'Mande o link para os amigos, na mesma sala ou em outra cidade.',
          'Votem e joguem: cada aparelho mostra o jogo inteiro. Se quiserem, uma tela grande entra depois com o código.',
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
        'O tabuleiro à vista de todos e a sua mão escondida no aparelho.',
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
        'Até 12 jogam, e mais 20 torcem e apostam da plateia. Quem chega no meio assiste pelo próprio aparelho, todos conversam no chat, e quem cai da internet volta para o mesmo lugar.',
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
        'Não. O Muvuki roda no navegador da TV, do computador e de qualquer aparelho.',
      ],
      [
        'Dá para jogar sem uma tela grande?',
        'Sim. Crie a sala em um aparelho e mande o link: cada aparelho mostra o jogo inteiro. Uma tela grande pode entrar depois com o código da sala.',
      ],
      [
        'Dá para jogar à distância?',
        'Sim. Na sala sem painel, cada pessoa joga de onde estiver. Para os jogos de conversa, liguem uma chamada de voz junto.',
      ],
      [
        'Quantas pessoas podem jogar?',
        'De 1 a 12 por sala, e mais 20 na plateia. Vários jogos funcionam com uma pessoa só ou contra robôs.',
      ],
      [
        'Onde posso abrir o painel?',
        'Em qualquer tela com navegador: computador, notebook, monitor, projetor ou TV. Na TV, abra o navegador e digite muvuki.party, ou ligue um computador por cabo HDMI.',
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
    whereValue: 'Com ou sem uma tela grande',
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
      'Sumô no painel: a plataforma com os avatares dos jogadores',
      'Corrida Maluca no aparelho: a pista e os números para escolher',
      'Labirinto no aparelho: o mapa e as setas de cada jogador',
    ],
  },
  en: {
    app: en,
    language: 'en',
    label: 'English',
    path: 'en/',
    games: 'games',
    changelog: {
      path: 'changelog',
      title: 'Changelog',
      description: 'What changed in every version of Muvuki: new games, improvements and fixes.',
      lead: 'What changed in every version, newest first. The same notes, in Portuguese, are on',
    },
    title: 'Muvuki: free party games to play with friends',
    description: (count) =>
      `${count} free party minigames to play with friends in the browser. Use a big screen as the board (TV, monitor or computer) and everyone’s own device as a controller, or play without the big screen. No sign-up, nothing to install.`,
    h1: 'Party games to play with friends, on a big screen or just on your own devices',
    lead: (count) =>
      `${count} free minigames for 1 to 12 people, right in the browser. No sign-up, no app and no controllers: everyone uses their own device.`,
    onPanel: 'Open the board on this screen',
    withoutPanel: 'Play without a big screen',
    nav: ['How it works', 'Games', 'Questions'],
    languages: 'Languages',
    home: 'Home',
    howTitle: 'Two ways to play',
    how: [
      [
        'With a big screen',
        [
          'Open muvuki.party on a TV, monitor, projector or computer and create a room on the board.',
          'Everyone points their camera at the QR code and picks a name and an avatar.',
          'Vote for a game. The big screen becomes the board and the devices become the controllers. Secrets only show up on your own device.',
        ],
      ],
      [
        'Without a big screen',
        [
          'Create the room on your own device.',
          'Send the link to your friends, in the same room or in another city.',
          'Vote and play: every device shows the whole game. If you like, a big screen can join later with the code.',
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
        'The board in plain sight and your hand hidden on your device.',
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
        'Up to 12 play, and 20 more cheer and bet from the audience. Latecomers watch the match on their own device, everyone can chat, and if your connection drops, your seat is kept.',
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
        'No. Muvuki runs in the browser of your TV, your computer or any other device.',
      ],
      [
        'Can we play without a big screen?',
        'Yes. Create the room on one device and send the link: every device shows the whole game. A big screen can join later with the room code.',
      ],
      [
        'Can we play remotely?',
        'Yes. In a room without a big screen everyone plays from wherever they are. For the talking games, start a voice call as well.',
      ],
      [
        'How many people can play?',
        'From 1 to 12 per room, plus 20 in the audience. Several games work with one person or against robots.',
      ],
      [
        'Where can I open the board?',
        'On any screen with a browser: computer, laptop, monitor, projector or TV. On a TV, open the browser and type muvuki.party, or connect a computer with an HDMI cable.',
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
    whereValue: 'With or without a big screen',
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
      'Sumo on the board: the platform with the players’ avatars',
      'The board race on a device: the track and the numbers to pick',
      'The maze on a device: the map and each player’s arrows',
    ],
  },
  es: {
    app: es,
    language: 'es',
    label: 'Español',
    path: 'es/',
    games: 'juegos',
    changelog: {
      path: 'novedades',
      title: 'Novedades',
      description: 'Qué cambió en cada versión de Muvuki: juegos nuevos, mejoras y correcciones.',
      lead: 'Qué cambió en cada versión, de la más nueva a la más antigua. Las mismas notas, en portugués, están en',
    },
    title: 'Muvuki: juegos de fiesta gratis para jugar con amigos',
    description: (count) =>
      `${count} minijuegos de fiesta gratis para jugar con amigos en el navegador. Usa una pantalla grande como tablero (TV, monitor o computadora) y el dispositivo de cada uno como control, o juega sin pantalla grande. Sin registro y sin instalar nada.`,
    h1: 'Juegos de fiesta para jugar con amigos, en una pantalla grande o solo en el dispositivo de cada uno',
    lead: (count) =>
      `${count} minijuegos gratis, de 1 a 12 personas, directo en el navegador. Sin registro, sin aplicación y sin mandos: cada uno usa su propio dispositivo.`,
    onPanel: 'Abrir el tablero en esta pantalla',
    withoutPanel: 'Jugar sin pantalla grande',
    nav: ['Cómo funciona', 'Juegos', 'Preguntas'],
    languages: 'Idiomas',
    home: 'Inicio',
    howTitle: 'Dos formas de jugar',
    how: [
      [
        'Con una pantalla grande',
        [
          'Abre muvuki.party en una TV, un monitor, un proyector o una computadora y crea la sala en el tablero.',
          'Cada persona apunta la cámara del dispositivo al código QR y elige nombre y avatar.',
          'Voten por un juego. La pantalla grande se vuelve el tablero y los dispositivos, los controles. Lo secreto solo aparece en tu dispositivo.',
        ],
      ],
      [
        'Sin pantalla grande',
        [
          'Crea la sala en tu dispositivo.',
          'Manda el enlace a tus amigos, en la misma sala o en otra ciudad.',
          'Voten y jueguen: cada aparato muestra el juego completo. Si quieren, una pantalla grande puede entrar después con el código.',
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
      board: [
        'Tablero y cartas',
        'El tablero a la vista de todos y tu mano oculta en el dispositivo.',
      ],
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
        'Juegan hasta 12, y 20 más animan y apuestan desde el público. Quien llega a mitad mira la partida en su propio dispositivo, todos hablan por el chat, y si se cae tu conexión, tu lugar se guarda.',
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
        'No. Muvuki funciona en el navegador de la TV, de la computadora y de cualquier dispositivo.',
      ],
      [
        '¿Se puede jugar sin una pantalla grande?',
        'Sí. Crea la sala en un dispositivo y manda el enlace: cada uno muestra el juego completo. Una pantalla grande puede entrar después con el código de la sala.',
      ],
      [
        '¿Se puede jugar a distancia?',
        'Sí. En la sala sin pantalla grande cada persona juega desde donde esté. Para los juegos de conversación, hagan también una llamada de voz.',
      ],
      [
        '¿Cuántas personas pueden jugar?',
        'De 1 a 12 por sala, y 20 más en el público. Varios juegos funcionan con una sola persona o contra robots.',
      ],
      [
        '¿Dónde puedo abrir el tablero?',
        'En cualquier pantalla con navegador: computadora, portátil, monitor, proyector o TV. En la TV, abre el navegador y escribe muvuki.party, o conecta una computadora por HDMI.',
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
    whereValue: 'Con o sin pantalla grande',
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
      'Sumo en el tablero: la plataforma con los avatares de los jugadores',
      'La carrera en el dispositivo: la pista y los números para elegir',
      'El laberinto en el dispositivo: el mapa y las flechas de cada jugador',
    ],
  },
};
