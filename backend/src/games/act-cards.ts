import type { Localized } from '@muvuki/shared';

/** `pt | en | es`, uma carta por linha. */
const parse = (lines: string): Localized<string>[] =>
  lines
    .trim()
    .split('\n')
    .map((line) => {
      const [pt, en, es] = line.split('|').map((name) => name.trim()) as [string, string, string];
      return { pt, en, es };
    });

/** Cartas da Mímica: coisas que dá para fazer sem falar. Novas entram sempre no fim. */
export const MIMIC_CARDS = parse(`
Escovar os dentes | Brushing your teeth | Cepillarse los dientes
Trocar uma lâmpada | Changing a light bulb | Cambiar una bombilla
Tirar uma selfie | Taking a selfie | Hacerse una selfie
Andar na corda bamba | Walking a tightrope | Caminar por la cuerda floja
Passar fio dental | Flossing | Usar hilo dental
Fritar um ovo | Frying an egg | Freír un huevo
Tocar bateria | Playing the drums | Tocar la batería
Pescar | Fishing | Pescar
Dirigir no trânsito | Driving in traffic | Conducir en un atasco
Pinguim | Penguin | Pingüino
Canguru | Kangaroo | Canguro
Cobra | Snake | Serpiente
Gorila | Gorilla | Gorila
Galinha | Chicken | Gallina
Zumbi | Zombie | Zombi
Vampiro | Vampire | Vampiro
Robô | Robot | Robot
Bebê | Baby | Bebé
Maestro | Orchestra conductor | Director de orquesta
Goleiro | Goalkeeper | Portero
Garçom | Waiter | Camarero
Dentista | Dentist | Dentista
Cabeleireiro | Hairdresser | Peluquero
Astronauta | Astronaut | Astronauta
Mágico | Magician | Mago
Surfar | Surfing | Surfear
Jogar boliche | Bowling | Jugar a los bolos
Jogar tênis | Playing tennis | Jugar al tenis
Lutar boxe | Boxing | Boxear
Levantar peso | Weightlifting | Levantar pesas
Andar a cavalo | Horse riding | Montar a caballo
Remar | Rowing | Remar
Pular corda | Jumping rope | Saltar a la comba
Fazer ioga | Doing yoga | Hacer yoga
Montar um móvel | Assembling furniture | Montar un mueble
Procurar as chaves | Looking for your keys | Buscar las llaves
Matar um pernilongo | Swatting a mosquito | Matar un mosquito
Dar banho no cachorro | Bathing a dog | Bañar al perro
Embrulhar um presente | Wrapping a present | Envolver un regalo
Abrir um guarda-chuva no vento | Opening an umbrella in the wind | Abrir un paraguas con viento
Comer macarrão | Eating spaghetti | Comer espaguetis
Comer algo muito picante | Eating something very spicy | Comer algo muy picante
Tomar sopa quente | Eating hot soup | Tomar sopa caliente
Descascar uma banana | Peeling a banana | Pelar un plátano
Chorar no cinema | Crying at the movies | Llorar en el cine
Dormir no ônibus | Falling asleep on the bus | Dormirse en el autobús
Perder o avião | Missing a flight | Perder el avión
Ficar preso no elevador | Being stuck in an elevator | Quedarse encerrado en el ascensor
Pisar em um chiclete | Stepping on gum | Pisar un chicle
Escorregar no gelo | Slipping on ice | Resbalar en el hielo
Falar em público com medo | Being nervous on stage | Hablar en público con miedo
Pedir alguém em casamento | Proposing marriage | Pedir matrimonio
Estátua da Liberdade | Statue of Liberty | Estatua de la Libertad
Montanha-russa | Roller coaster | Montaña rusa
Aspirador de pó | Vacuum cleaner | Aspiradora
Máquina de lavar | Washing machine | Lavadora
Helicóptero | Helicopter | Helicóptero
Semáforo | Traffic light | Semáforo
Torradeira | Toaster | Tostadora
Fantasma | Ghost | Fantasma
`);

/** Cartas do Quem Sou Eu?: personagens e figuras históricas que os três idiomas conhecem. Novas entram sempre no fim. */
export const WHO_CARDS = parse(`
Batman | Batman | Batman
Superman | Superman | Superman
Homem-Aranha | Spider-Man | Spider-Man
Mulher-Maravilha | Wonder Woman | Mujer Maravilla
Harry Potter | Harry Potter | Harry Potter
Darth Vader | Darth Vader | Darth Vader
Mestre Yoda | Yoda | Yoda
Shrek | Shrek | Shrek
Mickey Mouse | Mickey Mouse | Mickey Mouse
Pato Donald | Donald Duck | Pato Donald
Bob Esponja | SpongeBob | Bob Esponja
Pikachu | Pikachu | Pikachu
Super Mario | Super Mario | Super Mario
Sonic | Sonic | Sonic
Pac-Man | Pac-Man | Pac-Man
Homer Simpson | Homer Simpson | Homer Simpson
Scooby-Doo | Scooby-Doo | Scooby-Doo
Garfield | Garfield | Garfield
Branca de Neve | Snow White | Blancanieves
Cinderela | Cinderella | Cenicienta
Rapunzel | Rapunzel | Rapunzel
Pinóquio | Pinocchio | Pinocho
Peter Pan | Peter Pan | Peter Pan
Chapeuzinho Vermelho | Little Red Riding Hood | Caperucita Roja
Lobo Mau | Big Bad Wolf | Lobo Feroz
Papai Noel | Santa Claus | Papá Noel
Coelho da Páscoa | Easter Bunny | Conejo de Pascua
Fada do Dente | Tooth Fairy | Hada de los Dientes
Drácula | Dracula | Drácula
Frankenstein | Frankenstein | Frankenstein
King Kong | King Kong | King Kong
Godzilla | Godzilla | Godzilla
Robin Hood | Robin Hood | Robin Hood
Zorro | Zorro | El Zorro
Tarzan | Tarzan | Tarzán
Sherlock Holmes | Sherlock Holmes | Sherlock Holmes
James Bond | James Bond | James Bond
Indiana Jones | Indiana Jones | Indiana Jones
Capitão Gancho | Captain Hook | Capitán Garfio
Aladdin | Aladdin | Aladdín
Simba | Simba | Simba
Nemo | Nemo | Nemo
Barbie | Barbie | Barbie
Popeye | Popeye | Popeye
Cleópatra | Cleopatra | Cleopatra
Napoleão Bonaparte | Napoleon Bonaparte | Napoleón Bonaparte
Júlio César | Julius Caesar | Julio César
Albert Einstein | Albert Einstein | Albert Einstein
Isaac Newton | Isaac Newton | Isaac Newton
Leonardo da Vinci | Leonardo da Vinci | Leonardo da Vinci
Mona Lisa | Mona Lisa | La Mona Lisa
Vincent van Gogh | Vincent van Gogh | Vincent van Gogh
Frida Kahlo | Frida Kahlo | Frida Kahlo
William Shakespeare | William Shakespeare | William Shakespeare
Wolfgang Amadeus Mozart | Wolfgang Amadeus Mozart | Wolfgang Amadeus Mozart
Cristóvão Colombo | Christopher Columbus | Cristóbal Colón
Charles Chaplin | Charlie Chaplin | Charles Chaplin
Marie Curie | Marie Curie | Marie Curie
Zeus | Zeus | Zeus
Medusa | Medusa | Medusa
`);
