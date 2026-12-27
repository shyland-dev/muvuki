import type { Localized } from '@muvuki/shared';

export interface GroupSet {
  readonly name: string;
  readonly words: readonly string[];
}

/**
 * Grupos do Quatro Grupos. Uma palavra que cabe em mais de um deve aparecer em todos: é o que cria as pegadinhas e o
 * que permite ao jogo garantir uma solução só.
 */
export const GROUP_SETS: Localized<readonly GroupSet[]> = {
  pt: [
    {
      name: 'Cores',
      words: ['Rosa', 'Laranja', 'Vinho', 'Violeta', 'Salmão', 'Cinza', 'Prata', 'Azul', 'Creme'],
    },
    {
      name: 'Flores',
      words: ['Rosa', 'Violeta', 'Margarida', 'Girassol', 'Lírio', 'Orquídea', 'Tulipa', 'Cravo'],
    },
    {
      name: 'Frutas',
      words: ['Laranja', 'Manga', 'Lima', 'Pera', 'Uva', 'Banana', 'Figo', 'Kiwi', 'Caqui'],
    },
    { name: 'Partes da camisa', words: ['Manga', 'Gola', 'Bolso', 'Botão', 'Punho', 'Barra'] },
    {
      name: 'Partes do corpo',
      words: ['Punho', 'Joelho', 'Testa', 'Palma', 'Costas', 'Ombro', 'Queixo', 'Peito'],
    },
    {
      name: 'Peixes',
      words: ['Salmão', 'Pintado', 'Dourado', 'Atum', 'Sardinha', 'Tilápia', 'Bacalhau'],
    },
    {
      name: 'Temperos',
      words: ['Cravo', 'Canela', 'Louro', 'Orégano', 'Alecrim', 'Cominho', 'Pimenta'],
    },
    {
      name: 'Cores de cabelo',
      words: ['Louro', 'Ruivo', 'Grisalho', 'Castanho', 'Preto', 'Platinado'],
    },
    {
      name: 'Metais',
      words: ['Prata', 'Ouro', 'Cobre', 'Ferro', 'Bronze', 'Chumbo', 'Mercúrio', 'Zinco'],
    },
    {
      name: 'Planetas',
      words: ['Mercúrio', 'Vênus', 'Marte', 'Júpiter', 'Saturno', 'Netuno', 'Terra', 'Urano'],
    },
    {
      name: 'Deuses antigos',
      words: ['Vênus', 'Marte', 'Júpiter', 'Netuno', 'Zeus', 'Apolo', 'Atena', 'Thor'],
    },
    {
      name: 'Heróis',
      words: ['Thor', 'Hulk', 'Batman', 'Flash', 'Robin', 'Aquaman', 'Homem-Aranha'],
    },
    {
      name: 'Coisas da câmera',
      words: ['Flash', 'Lente', 'Foco', 'Zoom', 'Filtro', 'Tripé', 'Bateria'],
    },
    {
      name: 'Instrumentos',
      words: ['Bateria', 'Baixo', 'Triângulo', 'Violão', 'Flauta', 'Pandeiro', 'Harpa', 'Piano'],
    },
    {
      name: 'Formas',
      words: ['Triângulo', 'Cubo', 'Círculo', 'Estrela', 'Losango', 'Pirâmide', 'Cone'],
    },
    { name: 'Coisas do Egito', words: ['Pirâmide', 'Esfinge', 'Múmia', 'Faraó', 'Nilo', 'Camelo'] },
    {
      name: 'Coisas do céu',
      words: ['Estrela', 'Lua', 'Nuvem', 'Sol', 'Cometa', 'Avião', 'Balão'],
    },
    { name: 'Notas musicais', words: ['Sol', 'Lá', 'Dó', 'Ré', 'Mi', 'Fá', 'Si'] },
    {
      name: 'Coisas de festa',
      words: ['Balão', 'Bolo', 'Vela', 'Convite', 'Presente', 'Brigadeiro', 'Confete'],
    },
    {
      name: 'Partes do barco',
      words: ['Vela', 'Leme', 'Âncora', 'Casco', 'Mastro', 'Proa', 'Convés'],
    },
    { name: 'Partes do cavalo', words: ['Casco', 'Crina', 'Rabo', 'Focinho', 'Lombo', 'Pata'] },
    {
      name: 'Animais',
      words: ['Pata', 'Camelo', 'Zebra', 'Leão', 'Coelho', 'Tatu', 'Girafa', 'Macaco'],
    },
    {
      name: 'Signos',
      words: ['Leão', 'Peixes', 'Touro', 'Gêmeos', 'Virgem', 'Libra', 'Escorpião', 'Câncer'],
    },
    { name: 'Moedas', words: ['Libra', 'Real', 'Dólar', 'Euro', 'Peso', 'Iene', 'Rublo', 'Coroa'] },
    { name: 'Coisas de rei', words: ['Coroa', 'Trono', 'Castelo', 'Cetro', 'Reino', 'Manto'] },
    {
      name: 'Coisas de academia',
      words: ['Peso', 'Esteira', 'Halter', 'Toalha', 'Suor', 'Espelho', 'Barra'],
    },
    {
      name: 'Coisas do banheiro',
      words: ['Toalha', 'Espelho', 'Chuveiro', 'Sabonete', 'Pia', 'Ralo', 'Xampu'],
    },
    {
      name: 'Coisas de praia',
      words: ['Esteira', 'Areia', 'Onda', 'Guarda-sol', 'Boia', 'Concha', 'Canga'],
    },
    {
      name: 'Talheres e utensílios',
      words: ['Concha', 'Garfo', 'Colher', 'Faca', 'Espátula', 'Ralador', 'Peneira'],
    },
    { name: 'Danças', words: ['Samba', 'Forró', 'Valsa', 'Tango', 'Frevo', 'Salsa', 'Lambada'] },
    {
      name: 'Verduras e ervas',
      words: ['Salsa', 'Alface', 'Rúcula', 'Couve', 'Agrião', 'Espinafre', 'Coentro'],
    },
    { name: 'Massas', words: ['Lasanha', 'Nhoque', 'Macarrão', 'Ravióli', 'Pizza', 'Canelone'] },
    { name: 'Peças de xadrez', words: ['Torre', 'Bispo', 'Rei', 'Dama', 'Peão', 'Cavalo'] },
    {
      name: 'Brinquedos',
      words: ['Peão', 'Pipa', 'Boneca', 'Ioiô', 'Bola', 'Carrinho', 'Balanço'],
    },
    {
      name: 'Profissões',
      words: ['Peão', 'Bombeiro', 'Dentista', 'Professor', 'Piloto', 'Padeiro', 'Juiz'],
    },
    {
      name: 'Coisas do futebol',
      words: ['Juiz', 'Bola', 'Trave', 'Gol', 'Pênalti', 'Falta', 'Escanteio'],
    },
    { name: 'Bebidas', words: ['Vinho', 'Café', 'Suco', 'Cerveja', 'Chá', 'Leite', 'Água'] },
    {
      name: 'Estados do Brasil',
      words: ['Bahia', 'Ceará', 'Goiás', 'Acre', 'Paraná', 'Alagoas', 'Amazonas'],
    },
  ],
  en: [
    {
      name: 'Colors',
      words: ['Orange', 'Rose', 'Violet', 'Olive', 'Salmon', 'Silver', 'Teal', 'Navy', 'Peach'],
    },
    {
      name: 'Flowers',
      words: ['Rose', 'Violet', 'Daisy', 'Tulip', 'Lily', 'Iris', 'Poppy', 'Orchid'],
    },
    {
      name: 'Fruits',
      words: ['Orange', 'Peach', 'Kiwi', 'Date', 'Plum', 'Lime', 'Banana', 'Fig', 'Apple'],
    },
    {
      name: 'Birds',
      words: ['Kiwi', 'Crane', 'Robin', 'Swift', 'Eagle', 'Penguin', 'Duck', 'Swallow'],
    },
    {
      name: 'Superheroes',
      words: ['Robin', 'Thor', 'Hulk', 'Flash', 'Batman', 'Storm', 'Aquaman'],
    },
    { name: 'Weather', words: ['Storm', 'Hail', 'Rain', 'Fog', 'Wind', 'Snow', 'Thunder'] },
    {
      name: 'Camera things',
      words: ['Flash', 'Lens', 'Focus', 'Zoom', 'Filter', 'Tripod', 'Shutter'],
    },
    {
      name: 'Parts of the eye',
      words: ['Iris', 'Lens', 'Pupil', 'Retina', 'Cornea', 'Lash', 'Lid'],
    },
    {
      name: 'School people',
      words: ['Pupil', 'Teacher', 'Principal', 'Coach', 'Tutor', 'Librarian'],
    },
    {
      name: 'Ways to travel',
      words: ['Coach', 'Train', 'Plane', 'Ferry', 'Bike', 'Taxi', 'Subway'],
    },
    {
      name: 'Tools',
      words: ['Plane', 'Hammer', 'Saw', 'Drill', 'File', 'Wrench', 'Chisel', 'Level'],
    },
    {
      name: 'Office things',
      words: ['File', 'Stapler', 'Printer', 'Desk', 'Folder', 'Pen', 'Calendar'],
    },
    {
      name: 'Construction site',
      words: ['Crane', 'Drill', 'Helmet', 'Cement', 'Brick', 'Ladder', 'Scaffold'],
    },
    {
      name: 'Planets',
      words: ['Mercury', 'Venus', 'Mars', 'Saturn', 'Jupiter', 'Neptune', 'Earth', 'Uranus'],
    },
    {
      name: 'Metals',
      words: ['Mercury', 'Silver', 'Gold', 'Iron', 'Copper', 'Tin', 'Lead', 'Zinc'],
    },
    {
      name: 'Laundry day',
      words: ['Iron', 'Washer', 'Dryer', 'Basket', 'Soap', 'Hanger', 'Softener'],
    },
    {
      name: 'Ancient gods',
      words: ['Thor', 'Venus', 'Mars', 'Jupiter', 'Neptune', 'Zeus', 'Apollo', 'Athena'],
    },
    { name: 'Candy bars', words: ['Mars', 'Snickers', 'Twix', 'Bounty', 'KitKat', 'Milky Way'] },
    { name: 'Fish', words: ['Salmon', 'Bass', 'Tuna', 'Cod', 'Sole', 'Trout', 'Perch', 'Carp'] },
    {
      name: 'Instruments',
      words: ['Bass', 'Triangle', 'Drums', 'Harp', 'Flute', 'Piano', 'Violin', 'Organ'],
    },
    {
      name: 'Body parts',
      words: ['Organ', 'Sole', 'Palm', 'Chest', 'Elbow', 'Shin', 'Temple', 'Heel'],
    },
    { name: 'Parts of a shoe', words: ['Sole', 'Heel', 'Lace', 'Tongue', 'Buckle', 'Eyelet'] },
    { name: 'Trees', words: ['Palm', 'Olive', 'Oak', 'Pine', 'Maple', 'Willow', 'Birch', 'Cedar'] },
    { name: 'Shapes', words: ['Triangle', 'Circle', 'Star', 'Diamond', 'Cube', 'Cone', 'Oval'] },
    {
      name: 'Baseball words',
      words: ['Diamond', 'Pitcher', 'Glove', 'Bat', 'Base', 'Strike', 'Inning'],
    },
    { name: 'Bowling words', words: ['Strike', 'Spare', 'Pin', 'Lane', 'Gutter', 'Ball'] },
    {
      name: 'Halloween',
      words: ['Bat', 'Witch', 'Pumpkin', 'Ghost', 'Costume', 'Skeleton', 'Candy'],
    },
    {
      name: 'Kitchen things',
      words: ['Pitcher', 'Pan', 'Spoon', 'Whisk', 'Grater', 'Oven', 'Kettle'],
    },
    {
      name: 'Animals',
      words: ['Bat', 'Seal', 'Bear', 'Tiger', 'Zebra', 'Rabbit', 'Giraffe', 'Monkey'],
    },
    {
      name: 'Zodiac signs',
      words: ['Leo', 'Virgo', 'Libra', 'Aries', 'Gemini', 'Taurus', 'Pisces', 'Cancer'],
    },
    {
      name: 'Pirate things',
      words: ['Chest', 'Parrot', 'Anchor', 'Hook', 'Plank', 'Treasure', 'Eyepatch'],
    },
    {
      name: 'Things on a boat',
      words: ['Anchor', 'Sail', 'Deck', 'Mast', 'Rudder', 'Hull', 'Cabin'],
    },
    {
      name: 'Card game words',
      words: ['Deck', 'Suit', 'Ace', 'Joker', 'Shuffle', 'Deal', 'Spade'],
    },
    { name: 'Garden things', words: ['Spade', 'Hose', 'Rake', 'Seed', 'Shed', 'Fence', 'Pot'] },
    { name: 'Office clothes', words: ['Suit', 'Tie', 'Blazer', 'Shirt', 'Belt', 'Loafers'] },
    { name: 'Dances', words: ['Salsa', 'Tango', 'Waltz', 'Samba', 'Swing', 'Ballet', 'Polka'] },
    { name: 'Playground', words: ['Swing', 'Slide', 'Sandbox', 'Seesaw', 'Ladder', 'Bench'] },
    {
      name: 'Dips and sauces',
      words: ['Salsa', 'Ketchup', 'Mustard', 'Pesto', 'Guacamole', 'Hummus', 'Gravy'],
    },
  ],
  es: [
    {
      name: 'Colores',
      words: ['Rosa', 'Naranja', 'Violeta', 'Salmón', 'Gris', 'Plata', 'Azul', 'Marrón', 'Vino'],
    },
    {
      name: 'Flores',
      words: ['Rosa', 'Violeta', 'Margarita', 'Girasol', 'Lirio', 'Orquídea', 'Tulipán', 'Clavel'],
    },
    {
      name: 'Frutas',
      words: ['Naranja', 'Lima', 'Pera', 'Uva', 'Kiwi', 'Mango', 'Fresa', 'Cereza', 'Manzana'],
    },
    {
      name: 'Herramientas',
      words: ['Lima', 'Martillo', 'Sierra', 'Taladro', 'Pinza', 'Destornillador', 'Llave'],
    },
    {
      name: 'Capitales',
      words: ['Lima', 'Quito', 'Bogotá', 'Madrid', 'París', 'Roma', 'Lisboa', 'Santiago'],
    },
    {
      name: 'Partes de una sartén o cuchillo',
      words: ['Mango', 'Filo', 'Hoja', 'Punta', 'Base', 'Borde'],
    },
    {
      name: 'Partes de una planta',
      words: ['Hoja', 'Raíz', 'Tallo', 'Semilla', 'Flor', 'Rama', 'Espina'],
    },
    {
      name: 'Cócteles',
      words: ['Margarita', 'Mojito', 'Daiquiri', 'Piña colada', 'Martini', 'Bloody Mary'],
    },
    { name: 'Bebidas', words: ['Vino', 'Café', 'Jugo', 'Cerveza', 'Té', 'Leche', 'Agua'] },
    {
      name: 'Peces',
      words: ['Salmón', 'Atún', 'Sardina', 'Trucha', 'Bacalao', 'Merluza', 'Dorada'],
    },
    {
      name: 'Metales',
      words: ['Plata', 'Oro', 'Cobre', 'Hierro', 'Bronce', 'Plomo', 'Mercurio', 'Zinc'],
    },
    {
      name: 'Planetas',
      words: ['Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Neptuno', 'Tierra', 'Urano'],
    },
    {
      name: 'Dioses antiguos',
      words: ['Venus', 'Marte', 'Júpiter', 'Neptuno', 'Zeus', 'Apolo', 'Atenea', 'Thor'],
    },
    {
      name: 'Superhéroes',
      words: ['Thor', 'Hulk', 'Batman', 'Flash', 'Robin', 'Aquaman', 'Spider-Man'],
    },
    {
      name: 'Cosas de la cámara',
      words: ['Flash', 'Lente', 'Foco', 'Zoom', 'Filtro', 'Trípode', 'Batería'],
    },
    {
      name: 'Instrumentos',
      words: ['Batería', 'Bajo', 'Triángulo', 'Guitarra', 'Flauta', 'Arpa', 'Piano', 'Violín'],
    },
    {
      name: 'Figuras',
      words: ['Triángulo', 'Cubo', 'Círculo', 'Estrella', 'Rombo', 'Pirámide', 'Cono'],
    },
    {
      name: 'Cosas de Egipto',
      words: ['Pirámide', 'Esfinge', 'Momia', 'Faraón', 'Nilo', 'Camello'],
    },
    {
      name: 'Cosas del cielo',
      words: ['Estrella', 'Luna', 'Nube', 'Sol', 'Cometa', 'Avión', 'Globo'],
    },
    { name: 'Notas musicales', words: ['Sol', 'La', 'Do', 'Re', 'Mi', 'Fa', 'Si'] },
    {
      name: 'Juguetes',
      words: ['Cometa', 'Muñeca', 'Yoyó', 'Pelota', 'Trompo', 'Rompecabezas', 'Bloques'],
    },
    {
      name: 'Cosas de fiesta',
      words: ['Globo', 'Pastel', 'Vela', 'Regalo', 'Piñata', 'Confeti', 'Invitación'],
    },
    {
      name: 'Partes del barco',
      words: ['Vela', 'Timón', 'Ancla', 'Casco', 'Mástil', 'Proa', 'Cubierta'],
    },
    {
      name: 'Cosas de la moto',
      words: ['Casco', 'Rueda', 'Motor', 'Freno', 'Espejo', 'Asiento', 'Batería'],
    },
    {
      name: 'Animales',
      words: ['Camello', 'Cebra', 'León', 'Conejo', 'Jirafa', 'Mono', 'Tigre', 'Gato'],
    },
    {
      name: 'Signos del zodiaco',
      words: ['Leo', 'Piscis', 'Tauro', 'Géminis', 'Virgo', 'Libra', 'Aries', 'Cáncer'],
    },
    {
      name: 'Monedas',
      words: ['Libra', 'Dólar', 'Euro', 'Peso', 'Yen', 'Rublo', 'Corona', 'Real'],
    },
    { name: 'Cosas de rey', words: ['Corona', 'Trono', 'Castillo', 'Cetro', 'Reino', 'Palacio'] },
    {
      name: 'Cosas de gimnasio',
      words: ['Peso', 'Cinta', 'Mancuerna', 'Toalla', 'Sudor', 'Espejo', 'Barra'],
    },
    {
      name: 'Cosas del baño',
      words: ['Toalla', 'Espejo', 'Ducha', 'Jabón', 'Lavabo', 'Champú', 'Peine'],
    },
    {
      name: 'Cosas de playa',
      words: ['Arena', 'Ola', 'Sombrilla', 'Concha', 'Bikini', 'Flotador', 'Toalla'],
    },
    {
      name: 'Bailes',
      words: ['Salsa', 'Tango', 'Vals', 'Bachata', 'Merengue', 'Cumbia', 'Flamenco'],
    },
    {
      name: 'Postres',
      words: ['Merengue', 'Flan', 'Helado', 'Churro', 'Pastel', 'Galleta', 'Natilla'],
    },
    {
      name: 'Salsas y aderezos',
      words: ['Salsa', 'Kétchup', 'Mostaza', 'Mayonesa', 'Pesto', 'Guacamole', 'Alioli'],
    },
    { name: 'Piezas de ajedrez', words: ['Torre', 'Alfil', 'Rey', 'Dama', 'Peón', 'Caballo'] },
    {
      name: 'Partes del cuerpo',
      words: ['Rodilla', 'Frente', 'Palma', 'Espalda', 'Hombro', 'Codo', 'Pecho'],
    },
    {
      name: 'Profesiones',
      words: ['Bombero', 'Dentista', 'Profesor', 'Piloto', 'Panadero', 'Juez', 'Peón'],
    },
    {
      name: 'Países',
      words: ['Chile', 'Cuba', 'Perú', 'Francia', 'Japón', 'Egipto', 'Canadá', 'India'],
    },
  ],
};
