import type { Localized } from '@muvuki/shared';

/** Um nome por par de peças. Em português e espanhol, todas são masculinas. */
export const SHIP_NAMES: Localized<{
  readonly nouns: readonly string[];
  readonly adjectives: readonly string[];
  readonly join: (noun: string, adjective: string) => string;
}> = {
  pt: {
    nouns: [
      'Motor',
      'Radar',
      'Escudo',
      'Propulsor',
      'Reator',
      'Laser',
      'Tubo',
      'Painel',
      'Gerador',
      'Giroscópio',
      'Compressor',
      'Ventilador',
    ],
    adjectives: ['Turbo', 'Lunar', 'Solar', 'Nuclear', 'Sônico', 'Espacial', 'Elétrico', 'Reserva'],
    join: (noun, adjective) => `${noun} ${adjective}`,
  },
  en: {
    nouns: [
      'Engine',
      'Radar',
      'Shield',
      'Thruster',
      'Reactor',
      'Laser',
      'Pipe',
      'Panel',
      'Generator',
      'Gyroscope',
      'Compressor',
      'Fan',
    ],
    adjectives: ['Turbo', 'Lunar', 'Solar', 'Nuclear', 'Sonic', 'Space', 'Electric', 'Backup'],
    join: (noun, adjective) => `${adjective} ${noun}`,
  },
  es: {
    nouns: [
      'Motor',
      'Radar',
      'Escudo',
      'Propulsor',
      'Reactor',
      'Láser',
      'Tubo',
      'Panel',
      'Generador',
      'Giroscopio',
      'Compresor',
      'Ventilador',
    ],
    adjectives: [
      'Turbo',
      'Lunar',
      'Solar',
      'Nuclear',
      'Sónico',
      'Espacial',
      'Eléctrico',
      'Reserva',
    ],
    join: (noun, adjective) => `${noun} ${adjective}`,
  },
};
