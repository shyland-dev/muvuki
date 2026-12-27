import type { Localized } from '@muvuki/shared';

export type TabooCard = Localized<{ readonly word: string; readonly forbidden: readonly string[] }>;

/** A palavra e, depois dela, as quatro proibidas. */
const split = (line: string) => {
  const [word, ...forbidden] = line.split(', ');
  return { word: word!, forbidden };
};

/** Cartas do Palavra Proibida. Novas entram sempre no fim: a sala guarda pela posição as que já viu. */
export const TABOO_CARDS: readonly TabooCard[] = [
  [
    'Pizza, queijo, massa, fatia, Itália',
    'Pizza, cheese, dough, slice, Italy',
    'Pizza, queso, masa, porción, Italia',
  ],
  [
    'Praia, areia, mar, sol, férias',
    'Beach, sand, sea, sun, vacation',
    'Playa, arena, mar, sol, vacaciones',
  ],
  [
    'Elefante, tromba, grande, cinza, animal',
    'Elephant, trunk, big, gray, animal',
    'Elefante, trompa, grande, gris, animal',
  ],
  [
    'Futebol, bola, gol, time, campo',
    'Soccer, ball, goal, team, field',
    'Fútbol, pelota, gol, equipo, campo',
  ],
  [
    'Aniversário, bolo, vela, idade, parabéns',
    'Birthday, cake, candle, age, party',
    'Cumpleaños, pastel, vela, edad, fiesta',
  ],
  [
    'Guarda-chuva, chuva, molhar, abrir, água',
    'Umbrella, rain, wet, open, water',
    'Paraguas, lluvia, mojar, abrir, agua',
  ],
  [
    'Dentista, dente, boca, médico, dor',
    'Dentist, tooth, mouth, doctor, pain',
    'Dentista, diente, boca, médico, dolor',
  ],
  [
    'Avião, voar, céu, asa, piloto',
    'Airplane, fly, sky, wing, pilot',
    'Avión, volar, cielo, ala, piloto',
  ],
  [
    'Café, manhã, acordar, xícara, preto',
    'Coffee, morning, wake, cup, black',
    'Café, mañana, despertar, taza, negro',
  ],
  [
    'Vampiro, sangue, noite, morder, Drácula',
    'Vampire, blood, night, bite, Dracula',
    'Vampiro, sangre, noche, morder, Drácula',
  ],
  [
    'Geladeira, frio, comida, cozinha, porta',
    'Fridge, cold, food, kitchen, door',
    'Nevera, frío, comida, cocina, puerta',
  ],
  [
    'Pirata, navio, tesouro, olho, mar',
    'Pirate, ship, treasure, eye, sea',
    'Pirata, barco, tesoro, ojo, mar',
  ],
  [
    'Escada, subir, degrau, andar, elevador',
    'Stairs, climb, step, floor, elevator',
    'Escalera, subir, escalón, piso, ascensor',
  ],
  [
    'Cachorro, latir, animal, osso, gato',
    'Dog, bark, animal, bone, cat',
    'Perro, ladrar, animal, hueso, gato',
  ],
  [
    'Casamento, noiva, igreja, vestido, aliança',
    'Wedding, bride, church, dress, ring',
    'Boda, novia, iglesia, vestido, anillo',
  ],
  [
    'Sorvete, gelado, casquinha, sabor, verão',
    'Ice cream, cold, cone, flavor, summer',
    'Helado, frío, cono, sabor, verano',
  ],
  [
    'Biblioteca, livro, ler, silêncio, estante',
    'Library, book, read, quiet, shelf',
    'Biblioteca, libro, leer, silencio, estante',
  ],
  [
    'Bombeiro, fogo, água, mangueira, caminhão',
    'Firefighter, fire, water, hose, truck',
    'Bombero, fuego, agua, manguera, camión',
  ],
  [
    'Girafa, pescoço, alta, amarela, animal',
    'Giraffe, neck, tall, yellow, animal',
    'Jirafa, cuello, alta, amarilla, animal',
  ],
  [
    'Travesseiro, dormir, cama, cabeça, macio',
    'Pillow, sleep, bed, head, soft',
    'Almohada, dormir, cama, cabeza, suave',
  ],
  [
    'Internet, rede, computador, site, conexão',
    'Internet, web, computer, site, connection',
    'Internet, red, computadora, sitio, conexión',
  ],
  [
    'Relógio, hora, tempo, pulso, ponteiro',
    'Clock, hour, time, wall, tick',
    'Reloj, hora, tiempo, pulsera, aguja',
  ],
  [
    'Fantasma, medo, lençol, morto, casa',
    'Ghost, scared, sheet, dead, house',
    'Fantasma, miedo, sábana, muerto, casa',
  ],
  [
    'Cinema, filme, pipoca, tela, ingresso',
    'Cinema, movie, popcorn, screen, ticket',
    'Cine, película, palomitas, pantalla, entrada',
  ],
  [
    'Neve, frio, branco, inverno, boneco',
    'Snow, cold, white, winter, man',
    'Nieve, frío, blanco, invierno, muñeco',
  ],
  [
    'Escola, professor, aluno, aula, estudar',
    'School, teacher, student, class, study',
    'Escuela, profesor, alumno, clase, estudiar',
  ],
  [
    'Bicicleta, pedal, roda, duas, andar',
    'Bicycle, pedal, wheel, two, ride',
    'Bicicleta, pedal, rueda, dos, montar',
  ],
  [
    'Espelho, reflexo, vidro, ver, rosto',
    'Mirror, reflection, glass, see, face',
    'Espejo, reflejo, vidrio, ver, cara',
  ],
  [
    'Robô, máquina, metal, futuro, humano',
    'Robot, machine, metal, future, human',
    'Robot, máquina, metal, futuro, humano',
  ],
  [
    'Banana, fruta, amarela, macaco, casca',
    'Banana, fruit, yellow, monkey, peel',
    'Banana, fruta, amarilla, mono, cáscara',
  ],
  [
    'Hospital, médico, doente, enfermeira, ambulância',
    'Hospital, doctor, sick, nurse, ambulance',
    'Hospital, médico, enfermo, enfermera, ambulancia',
  ],
  [
    'Violão, corda, música, tocar, instrumento',
    'Guitar, string, music, play, instrument',
    'Guitarra, cuerda, música, tocar, instrumento',
  ],
  [
    'Óculos, olho, ver, lente, rosto',
    'Glasses, eye, see, lens, face',
    'Gafas, ojo, ver, lente, cara',
  ],
  [
    'Vulcão, lava, montanha, fogo, explodir',
    'Volcano, lava, mountain, fire, explode',
    'Volcán, lava, montaña, fuego, explotar',
  ],
  [
    'Sapato, pé, andar, cadarço, tênis',
    'Shoe, foot, walk, lace, sneaker',
    'Zapato, pie, caminar, cordón, tenis',
  ],
  [
    'Natal, presente, dezembro, árvore, Noel',
    'Christmas, gift, December, tree, Santa',
    'Navidad, regalo, diciembre, árbol, Noel',
  ],
  [
    'Mosquito, picar, inseto, sangue, zumbido',
    'Mosquito, bite, insect, blood, buzz',
    'Mosquito, picar, insecto, sangre, zumbido',
  ],
  [
    'Detetive, crime, pista, lupa, polícia',
    'Detective, crime, clue, magnifying glass, police',
    'Detective, crimen, pista, lupa, policía',
  ],
  [
    'Chocolate, doce, cacau, barra, Páscoa',
    'Chocolate, sweet, cocoa, bar, brown',
    'Chocolate, dulce, cacao, barra, marrón',
  ],
  [
    'Astronauta, espaço, lua, foguete, planeta',
    'Astronaut, space, moon, rocket, planet',
    'Astronauta, espacio, luna, cohete, planeta',
  ],
  [
    'Barba, rosto, homem, pelo, raspar',
    'Beard, face, man, hair, shave',
    'Barba, cara, hombre, pelo, afeitar',
  ],
  [
    'Semáforo, trânsito, vermelho, verde, carro',
    'Traffic light, stop, red, green, car',
    'Semáforo, tráfico, rojo, verde, coche',
  ],
  [
    'Pinguim, gelo, preto, ave, frio',
    'Penguin, ice, black, bird, cold',
    'Pingüino, hielo, negro, ave, frío',
  ],
  [
    'Mochila, costas, escola, carregar, viagem',
    'Backpack, back, school, carry, travel',
    'Mochila, espalda, escuela, cargar, viaje',
  ],
  [
    'Telefone, ligar, falar, número, celular',
    'Phone, call, talk, number, mobile',
    'Teléfono, llamar, hablar, número, celular',
  ],
  [
    'Palhaço, circo, nariz, engraçado, vermelho',
    'Clown, circus, nose, funny, red',
    'Payaso, circo, nariz, gracioso, rojo',
  ],
  [
    'Banho, chuveiro, água, sabonete, limpo',
    'Bath, shower, water, soap, clean',
    'Baño, ducha, agua, jabón, limpio',
  ],
  [
    'Hambúrguer, pão, carne, queijo, lanche',
    'Burger, bun, meat, cheese, fries',
    'Hamburguesa, pan, carne, queso, papas',
  ],
  [
    'Aranha, teia, oito, patas, inseto',
    'Spider, web, eight, legs, insect',
    'Araña, tela, ocho, patas, insecto',
  ],
  [
    'Cabeleireiro, cabelo, cortar, tesoura, salão',
    'Hairdresser, hair, cut, scissors, salon',
    'Peluquero, pelo, cortar, tijeras, salón',
  ],
  [
    'Zumbi, morto, cérebro, vivo, comer',
    'Zombie, dead, brain, alive, eat',
    'Zombi, muerto, cerebro, vivo, comer',
  ],
  [
    'Abelha, mel, picar, flor, amarela',
    'Bee, honey, sting, flower, yellow',
    'Abeja, miel, picar, flor, amarilla',
  ],
  [
    'Mágico, truque, coelho, cartola, varinha',
    'Magician, trick, rabbit, hat, wand',
    'Mago, truco, conejo, sombrero, varita',
  ],
  [
    'Piscina, nadar, água, verão, mergulhar',
    'Pool, swim, water, summer, dive',
    'Piscina, nadar, agua, verano, saltar',
  ],
  [
    'Dinheiro, comprar, rico, nota, banco',
    'Money, buy, rich, bill, bank',
    'Dinero, comprar, rico, billete, banco',
  ],
  [
    'Ronco, dormir, barulho, nariz, noite',
    'Snoring, sleep, noise, nose, night',
    'Ronquido, dormir, ruido, nariz, noche',
  ],
  [
    'Dragão, fogo, voar, asa, castelo',
    'Dragon, fire, fly, wing, castle',
    'Dragón, fuego, volar, ala, castillo',
  ],
  [
    'Selfie, foto, celular, câmera, rosto',
    'Selfie, photo, phone, camera, face',
    'Selfi, foto, celular, cámara, cara',
  ],
  [
    'Trem, trilho, vagão, estação, viagem',
    'Train, track, car, station, travel',
    'Tren, vía, vagón, estación, viaje',
  ],
  [
    'Cebola, chorar, cortar, legume, camada',
    'Onion, cry, cut, vegetable, layer',
    'Cebolla, llorar, cortar, verdura, capa',
  ],
].map(([pt, en, es]) => ({ pt: split(pt!), en: split(en!), es: split(es!) }));
