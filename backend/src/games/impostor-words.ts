import type { Localized } from '@muvuki/shared';

export interface WordSet {
  readonly category: string;
  readonly words: readonly string[];
}

/** Cada idioma tem as próprias palavras, com exemplos comuns onde ele é falado. */
export const WORD_SETS: Localized<readonly WordSet[]> = {
  pt: [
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
  ],
  en: [
    {
      category: 'Food',
      words: ['Pizza', 'Lasagna', 'Sushi', 'Hamburger', 'Pancake', 'Popcorn', 'Taco', 'Barbecue'],
    },
    {
      category: 'Animal',
      words: ['Elephant', 'Penguin', 'Shark', 'Kangaroo', 'Owl', 'Turtle', 'Bat', 'Giraffe'],
    },
    {
      category: 'Place',
      words: ['Beach', 'Hospital', 'Airport', 'Cinema', 'School', 'Gym', 'Supermarket', 'Library'],
    },
    {
      category: 'Job',
      words: [
        'Firefighter',
        'Dentist',
        'Astronaut',
        'Teacher',
        'Magician',
        'Pilot',
        'Baker',
        'Plumber',
      ],
    },
    {
      category: 'Object',
      words: [
        'Umbrella',
        'Refrigerator',
        'Guitar',
        'Scissors',
        'Mirror',
        'Clock',
        'Pillow',
        'Flashlight',
      ],
    },
    {
      category: 'Sport',
      words: [
        'Soccer',
        'Swimming',
        'Volleyball',
        'Boxing',
        'Surfing',
        'Tennis',
        'Skateboarding',
        'Judo',
      ],
    },
    {
      category: 'Celebration',
      words: [
        'Carnival',
        'Wedding',
        'Christmas',
        'Birthday',
        'Halloween',
        'Graduation',
        'Easter',
        'Thanksgiving',
      ],
    },
  ],
  es: [
    {
      category: 'Comida',
      words: ['Pizza', 'Paella', 'Sushi', 'Empanada', 'Lasaña', 'Tortilla', 'Taco', 'Hamburguesa'],
    },
    {
      category: 'Animal',
      words: [
        'Elefante',
        'Pingüino',
        'Tiburón',
        'Canguro',
        'Búho',
        'Tortuga',
        'Murciélago',
        'Jirafa',
      ],
    },
    {
      category: 'Lugar',
      words: [
        'Playa',
        'Hospital',
        'Aeropuerto',
        'Cine',
        'Escuela',
        'Gimnasio',
        'Supermercado',
        'Biblioteca',
      ],
    },
    {
      category: 'Profesión',
      words: [
        'Bombero',
        'Dentista',
        'Astronauta',
        'Profesor',
        'Mago',
        'Piloto',
        'Panadero',
        'Albañil',
      ],
    },
    {
      category: 'Objeto',
      words: [
        'Paraguas',
        'Refrigerador',
        'Guitarra',
        'Tijeras',
        'Espejo',
        'Reloj',
        'Almohada',
        'Linterna',
      ],
    },
    {
      category: 'Deporte',
      words: ['Fútbol', 'Natación', 'Voleibol', 'Boxeo', 'Surf', 'Tenis', 'Patinaje', 'Judo'],
    },
    {
      category: 'Fiesta',
      words: [
        'Carnaval',
        'Boda',
        'Navidad',
        'Cumpleaños',
        'Graduación',
        'Pascua',
        'Halloween',
        'Quinceañera',
      ],
    },
  ],
};
