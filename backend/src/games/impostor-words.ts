export interface WordSet {
  readonly category: string;
  readonly words: readonly string[];
}

export const WORD_SETS: readonly WordSet[] = [
  {
    category: 'Comida',
    words: [
      'Pizza',
      'Feijoada',
      'Sushi',
      'Coxinha',
      'Lasanha',
      'Churrasco',
      'Tapioca',
      'Hambúrguer',
    ],
  },
  {
    category: 'Animal',
    words: [
      'Elefante',
      'Pinguim',
      'Tubarão',
      'Capivara',
      'Coruja',
      'Canguru',
      'Tartaruga',
      'Morcego',
    ],
  },
  {
    category: 'Lugar',
    words: [
      'Praia',
      'Hospital',
      'Aeroporto',
      'Cinema',
      'Escola',
      'Academia',
      'Supermercado',
      'Cemitério',
    ],
  },
  {
    category: 'Profissão',
    words: [
      'Bombeiro',
      'Dentista',
      'Astronauta',
      'Professor',
      'Pedreiro',
      'Mágico',
      'Piloto',
      'Padeiro',
    ],
  },
  {
    category: 'Objeto',
    words: [
      'Guarda-chuva',
      'Geladeira',
      'Violão',
      'Tesoura',
      'Espelho',
      'Relógio',
      'Travesseiro',
      'Lanterna',
    ],
  },
  {
    category: 'Esporte',
    words: ['Futebol', 'Natação', 'Vôlei', 'Boxe', 'Surfe', 'Tênis', 'Skate', 'Judô'],
  },
  {
    category: 'Festa',
    words: [
      'Carnaval',
      'Casamento',
      'Natal',
      'Aniversário',
      'Festa junina',
      'Formatura',
      'Réveillon',
      'Páscoa',
    ],
  },
];
