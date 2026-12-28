import type { Localized } from '@muvuki/shared';

type Pair = readonly [string, string];

/** Dois caminhos leves, sem resposta certa. */
export const RATHER_PAIRS: readonly Localized<Pair>[] = [
  {
    pt: ['Voar', 'Ficar invisível'],
    en: ['Fly', 'Turn invisible'],
    es: ['Volar', 'Ser invisible'],
  },
  {
    pt: ['Viver na praia', 'Viver na montanha'],
    en: ['Live at the beach', 'Live in the mountains'],
    es: ['Vivir en la playa', 'Vivir en la montaña'],
  },
  {
    pt: ['Viajar para o passado', 'Viajar para o futuro'],
    en: ['Travel to the past', 'Travel to the future'],
    es: ['Viajar al pasado', 'Viajar al futuro'],
  },
  {
    pt: ['Só doce para sempre', 'Só salgado para sempre'],
    en: ['Only sweet food forever', 'Only salty food forever'],
    es: ['Solo dulce para siempre', 'Solo salado para siempre'],
  },
  {
    pt: ['Falar com animais', 'Falar todas as línguas'],
    en: ['Talk to animals', 'Speak every language'],
    es: ['Hablar con animales', 'Hablar todos los idiomas'],
  },
  {
    pt: ['Um mês sem internet', 'Um mês sem banho quente'],
    en: ['A month without internet', 'A month without hot showers'],
    es: ['Un mes sin internet', 'Un mes sin agua caliente'],
  },
  {
    pt: ['Acordar às 5 h todo dia', 'Dormir às 5 h todo dia'],
    en: ['Wake up at 5 a.m. every day', 'Go to bed at 5 a.m. every day'],
    es: ['Despertar a las 5 cada día', 'Acostarse a las 5 cada día'],
  },
  { pt: ['Cachorro', 'Gato'], en: ['Dog', 'Cat'], es: ['Perro', 'Gato'] },
  {
    pt: ['Verão eterno', 'Inverno eterno'],
    en: ['Endless summer', 'Endless winter'],
    es: ['Verano eterno', 'Invierno eterno'],
  },
  {
    pt: ['Ler pensamentos', 'Prever o futuro'],
    en: ['Read minds', 'See the future'],
    es: ['Leer mentes', 'Ver el futuro'],
  },
  {
    pt: ['Pizza todo dia', 'Hambúrguer todo dia'],
    en: ['Pizza every day', 'Burgers every day'],
    es: ['Pizza todos los días', 'Hamburguesa todos los días'],
  },
  {
    pt: ['Explorar o espaço', 'Explorar o fundo do mar'],
    en: ['Explore space', 'Explore the deep sea'],
    es: ['Explorar el espacio', 'Explorar el fondo del mar'],
  },
  {
    pt: ['Ter pés gigantes', 'Ter mãos gigantes'],
    en: ['Have giant feet', 'Have giant hands'],
    es: ['Tener pies gigantes', 'Tener manos gigantes'],
  },
  {
    pt: ['Cantar tudo o que fala', 'Dançar sempre que anda'],
    en: ['Sing everything you say', 'Dance everywhere you walk'],
    es: ['Cantar todo lo que dices', 'Bailar cada vez que caminas'],
  },
  {
    pt: ['Lutar com 100 patos pequenos', 'Lutar com 1 pato gigante'],
    en: ['Fight 100 tiny ducks', 'Fight 1 giant duck'],
    es: ['Luchar con 100 patitos', 'Luchar con 1 pato gigante'],
  },
  {
    pt: ['Perder o celular', 'Perder a mala na viagem'],
    en: ['Lose your phone', 'Lose your luggage on a trip'],
    es: ['Perder el celular', 'Perder la maleta en un viaje'],
  },
  {
    pt: ['Filme em casa', 'Filme no cinema'],
    en: ['Movie at home', 'Movie at the theater'],
    es: ['Película en casa', 'Película en el cine'],
  },
  {
    pt: ['Ser famoso', 'Ser anônimo e rico'],
    en: ['Be famous', 'Be rich and unknown'],
    es: ['Ser famoso', 'Ser rico y anónimo'],
  },
  {
    pt: ['Montanha-russa', 'Casa mal-assombrada'],
    en: ['Roller coaster', 'Haunted house'],
    es: ['Montaña rusa', 'Casa embrujada'],
  },
  {
    pt: ['Nunca mais tomar café', 'Nunca mais comer chocolate'],
    en: ['Never drink coffee again', 'Never eat chocolate again'],
    es: ['Nunca más tomar café', 'Nunca más comer chocolate'],
  },
  {
    pt: ['Chegar uma hora antes', 'Chegar uma hora depois'],
    en: ['Arrive an hour early', 'Arrive an hour late'],
    es: ['Llegar una hora antes', 'Llegar una hora tarde'],
  },
  {
    pt: ['Cozinhar', 'Lavar a louça'],
    en: ['Cook', 'Wash the dishes'],
    es: ['Cocinar', 'Lavar los platos'],
  },
  {
    pt: ['Um dragão de estimação', 'Um robô ajudante'],
    en: ['A pet dragon', 'A helper robot'],
    es: ['Un dragón de mascota', 'Un robot ayudante'],
  },
  {
    pt: ['Acampar na floresta', 'Hotel no centro da cidade'],
    en: ['Camp in the forest', 'Hotel downtown'],
    es: ['Acampar en el bosque', 'Hotel en el centro'],
  },
  {
    pt: ['Nunca sentir frio', 'Nunca sentir calor'],
    en: ['Never feel cold', 'Never feel hot'],
    es: ['Nunca sentir frío', 'Nunca sentir calor'],
  },
  {
    pt: ['Teletransporte', 'Parar o tempo'],
    en: ['Teleport', 'Stop time'],
    es: ['Teletransportarse', 'Detener el tiempo'],
  },
  {
    pt: ['Só músicas dos anos 80', 'Só músicas de hoje'],
    en: ['Only music from the 80s', "Only today's music"],
    es: ['Solo música de los 80', 'Solo música de hoy'],
  },
  {
    pt: ['Espirrar purpurina', 'Soluçar bolhas de sabão'],
    en: ['Sneeze glitter', 'Hiccup soap bubbles'],
    es: ['Estornudar purpurina', 'Hipo con burbujas de jabón'],
  },
  {
    pt: ['Mandar áudio', 'Mandar texto'],
    en: ['Send a voice message', 'Send a text'],
    es: ['Mandar un audio', 'Mandar un texto'],
  },
  {
    pt: ['Ser o vilão do filme', 'Ser o herói do filme'],
    en: ["Be the movie's villain", "Be the movie's hero"],
    es: ['Ser el villano de la película', 'Ser el héroe de la película'],
  },
  {
    pt: ['Janela do avião', 'Corredor do avião'],
    en: ['Window seat', 'Aisle seat'],
    es: ['Asiento de ventanilla', 'Asiento de pasillo'],
  },
  {
    pt: ['Festa com 100 pessoas', 'Noite com 3 amigos'],
    en: ['Party with 100 people', 'Night with 3 friends'],
    es: ['Fiesta con 100 personas', 'Noche con 3 amigos'],
  },
  {
    pt: ['Ter 3 metros de altura', 'Ter 30 centímetros de altura'],
    en: ['Be 10 feet tall', 'Be 1 foot tall'],
    es: ['Medir 3 metros', 'Medir 30 centímetros'],
  },
  {
    pt: ['Comer pizza com abacaxi', 'Comer pizza com banana'],
    en: ['Pizza with pineapple', 'Pizza with banana'],
    es: ['Pizza con piña', 'Pizza con plátano'],
  },
  {
    pt: ['Nunca mais pegar trânsito', 'Nunca mais pegar fila'],
    en: ['Never be stuck in traffic', 'Never wait in line'],
    es: ['Nunca más tráfico', 'Nunca más hacer fila'],
  },
  {
    pt: ['Saber tocar todo instrumento', 'Saber jogar todo esporte'],
    en: ['Play every instrument', 'Play every sport'],
    es: ['Tocar todos los instrumentos', 'Jugar todos los deportes'],
  },
  {
    pt: ['Dormir em rede', 'Dormir em beliche'],
    en: ['Sleep in a hammock', 'Sleep in a bunk bed'],
    es: ['Dormir en hamaca', 'Dormir en litera'],
  },
  { pt: ['Livro', 'Série'], en: ['Book', 'TV series'], es: ['Libro', 'Serie'] },
];
