import type { Localized } from '@muvuki/shared';

export interface Fact {
  readonly text: Localized<string>;
  readonly answer: boolean;
}

const fact = (answer: boolean, pt: string, en: string, es: string): Fact => ({
  answer,
  text: { pt, en, es },
});

/** Só fatos estáveis e mitos conhecidos. */
export const FACTS: readonly Fact[] = [
  fact(
    true,
    'Polvos têm três corações.',
    'Octopuses have three hearts.',
    'Los pulpos tienen tres corazones.',
  ),
  fact(
    false,
    'A Muralha da China é visível da Lua a olho nu.',
    'The Great Wall of China is visible from the Moon with the naked eye.',
    'La Muralla China se ve desde la Luna a simple vista.',
  ),
  fact(
    true,
    'O mel pode durar anos sem estragar.',
    'Honey can last for years without spoiling.',
    'La miel puede durar años sin echarse a perder.',
  ),
  fact(false, 'Morcegos são cegos.', 'Bats are blind.', 'Los murciélagos son ciegos.'),
  fact(
    true,
    'Vênus gira no sentido contrário ao da Terra.',
    'Venus spins in the opposite direction to Earth.',
    'Venus gira en sentido contrario al de la Tierra.',
  ),
  fact(
    false,
    'O Sol é a maior estrela do Universo.',
    'The Sun is the largest star in the Universe.',
    'El Sol es la estrella más grande del Universo.',
  ),
  fact(
    false,
    'Usamos só 10% do cérebro.',
    'We only use 10% of our brain.',
    'Solo usamos el 10% del cerebro.',
  ),
  fact(
    true,
    'Bananas são levemente radioativas.',
    'Bananas are slightly radioactive.',
    'Los plátanos son ligeramente radiactivos.',
  ),
  fact(
    false,
    'Avestruzes enterram a cabeça na areia quando têm medo.',
    'Ostriches bury their heads in the sand when scared.',
    'Las avestruces entierran la cabeza en la arena cuando tienen miedo.',
  ),
  fact(
    true,
    'A Antártida é o maior deserto do mundo.',
    'Antarctica is the largest desert in the world.',
    'La Antártida es el desierto más grande del mundo.',
  ),
  fact(
    false,
    'Touros se irritam com a cor vermelha.',
    'Bulls get angry at the color red.',
    'A los toros les enfurece el color rojo.',
  ),
  fact(
    true,
    'Flamingos são rosa por causa do que comem.',
    'Flamingos are pink because of what they eat.',
    'Los flamencos son rosados por lo que comen.',
  ),
  fact(
    false,
    'Camelos guardam água nas corcovas.',
    'Camels store water in their humps.',
    'Los camellos guardan agua en las jorobas.',
  ),
  fact(
    true,
    'A Rússia faz fronteira com a Noruega.',
    'Russia shares a border with Norway.',
    'Rusia tiene frontera con Noruega.',
  ),
  fact(
    true,
    'A Torre Eiffel fica mais alta no calor.',
    'The Eiffel Tower gets taller in the heat.',
    'La Torre Eiffel se vuelve más alta con el calor.',
  ),
  fact(
    false,
    'Um raio nunca cai duas vezes no mesmo lugar.',
    'Lightning never strikes the same place twice.',
    'Un rayo nunca cae dos veces en el mismo lugar.',
  ),
  fact(
    true,
    'Para a botânica, o tomate é uma fruta.',
    'In botany, the tomato is a fruit.',
    'Para la botánica, el tomate es una fruta.',
  ),
  fact(
    true,
    'Golfinhos dormem com metade do cérebro por vez.',
    'Dolphins sleep with half of their brain at a time.',
    'Los delfines duermen con medio cerebro cada vez.',
  ),
  fact(
    false,
    'A memória dos peixes dura três segundos.',
    'Fish have a three-second memory.',
    'La memoria de los peces dura tres segundos.',
  ),
  fact(
    true,
    'O unicórnio é o animal nacional da Escócia.',
    "The unicorn is Scotland's national animal.",
    'El unicornio es el animal nacional de Escocia.',
  ),
  fact(
    false,
    'Napoleão era muito mais baixo que os homens da época.',
    'Napoleon was much shorter than the men of his time.',
    'Napoleón era mucho más bajo que los hombres de su época.',
  ),
  fact(
    true,
    'Quem engravida nos cavalos-marinhos é o macho.',
    'In seahorses, it is the male that gets pregnant.',
    'En los caballitos de mar, el que queda embarazado es el macho.',
  ),
  fact(
    false,
    'Cabelo raspado cresce mais grosso.',
    'Shaved hair grows back thicker.',
    'El pelo afeitado crece más grueso.',
  ),
  fact(
    true,
    'O Alasca já pertenceu à Rússia.',
    'Alaska once belonged to Russia.',
    'Alaska perteneció a Rusia.',
  ),
  fact(
    true,
    'Coalas têm impressões digitais.',
    'Koalas have fingerprints.',
    'Los koalas tienen huellas dactilares.',
  ),
  fact(false, 'Aranhas são insetos.', 'Spiders are insects.', 'Las arañas son insectos.'),
  fact(
    true,
    'O diamante é feito de carbono.',
    'Diamonds are made of carbon.',
    'El diamante está hecho de carbono.',
  ),
  fact(
    true,
    'O som viaja mais rápido na água do que no ar.',
    'Sound travels faster in water than in air.',
    'El sonido viaja más rápido en el agua que en el aire.',
  ),
  fact(
    false,
    'A Lua tem luz própria.',
    'The Moon makes its own light.',
    'La Luna tiene luz propia.',
  ),
  fact(
    true,
    'Saturno é menos denso que a água.',
    'Saturn is less dense than water.',
    'Saturno es menos denso que el agua.',
  ),
  fact(
    false,
    'Marte é maior que a Terra.',
    'Mars is bigger than Earth.',
    'Marte es más grande que la Tierra.',
  ),
  fact(
    true,
    'Elefantes adultos não conseguem pular.',
    'Adult elephants cannot jump.',
    'Los elefantes adultos no pueden saltar.',
  ),
  fact(
    false,
    'O polo Sul é mais quente que o polo Norte.',
    'The South Pole is warmer than the North Pole.',
    'El polo Sur es más cálido que el polo Norte.',
  ),
  fact(
    true,
    'O Canadá é o país com mais lagos do mundo.',
    'Canada has more lakes than any other country.',
    'Canadá es el país con más lagos del mundo.',
  ),
  fact(
    true,
    'A França faz fronteira com o Brasil.',
    'France shares a border with Brazil.',
    'Francia tiene frontera con Brasil.',
  ),
  fact(
    false,
    'O Nilo fica na América do Sul.',
    'The Nile is in South America.',
    'El Nilo está en América del Sur.',
  ),
  fact(
    true,
    'O amendoim é parente do feijão.',
    'Peanuts are related to beans.',
    'El cacahuate es pariente del frijol.',
  ),
  fact(
    false,
    'Toda centopeia tem exatamente cem patas.',
    'Every centipede has exactly one hundred legs.',
    'Todos los ciempiés tienen exactamente cien patas.',
  ),
  fact(
    true,
    'Só as abelhas fêmeas ferroam.',
    'Only female bees sting.',
    'Solo pican las abejas hembra.',
  ),
  fact(
    false,
    'São os mosquitos machos que picam.',
    'It is the male mosquitoes that bite.',
    'Son los mosquitos machos los que pican.',
  ),
  fact(
    false,
    'O sangue dentro das veias é azul.',
    'Blood inside the veins is blue.',
    'La sangre dentro de las venas es azul.',
  ),
  fact(
    true,
    'A língua do camaleão pode ser mais longa que o corpo dele.',
    "A chameleon's tongue can be longer than its body.",
    'La lengua del camaleón puede ser más larga que su cuerpo.',
  ),
  fact(
    false,
    'Os vikings lutavam com capacetes de chifres.',
    'Vikings wore horned helmets in battle.',
    'Los vikingos luchaban con cascos de cuernos.',
  ),
  fact(
    false,
    'Einstein foi reprovado em matemática na escola.',
    'Einstein failed math at school.',
    'Einstein reprobó matemáticas en la escuela.',
  ),
  fact(
    true,
    'Cleópatra viveu mais perto da ida à Lua do que da construção da Grande Pirâmide.',
    'Cleopatra lived closer to the Moon landing than to the building of the Great Pyramid.',
    'Cleopatra vivió más cerca de la llegada a la Luna que de la construcción de la Gran Pirámide.',
  ),
  fact(
    false,
    'O ano-luz é uma medida de tempo.',
    'A light-year is a measure of time.',
    'El año luz es una medida de tiempo.',
  ),
  fact(
    true,
    'Um bebê nasce com mais ossos que um adulto.',
    'A baby is born with more bones than an adult has.',
    'Un bebé nace con más huesos que un adulto.',
  ),
  fact(
    false,
    'Um quilo de ferro pesa mais que um quilo de algodão.',
    'A kilo of iron weighs more than a kilo of cotton.',
    'Un kilo de hierro pesa más que un kilo de algodón.',
  ),
  fact(
    true,
    'O grão de café é a semente de uma fruta.',
    'A coffee bean is the seed of a fruit.',
    'El grano de café es la semilla de una fruta.',
  ),
  fact(false, 'Baleias são peixes.', 'Whales are fish.', 'Las ballenas son peces.'),
  fact(
    true,
    'Tubarões existem há mais tempo que as árvores.',
    'Sharks have existed for longer than trees.',
    'Los tiburones existen desde antes que los árboles.',
  ),
  fact(
    true,
    'O Vaticano fica dentro da cidade de Roma.',
    'Vatican City is inside the city of Rome.',
    'El Vaticano está dentro de la ciudad de Roma.',
  ),
];
