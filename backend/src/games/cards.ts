import type { ColorCard, SuitCard } from '@muvuki/shared';

/** Baralho comum, sem curingas. O ás vale 14. */
export function suitDeck(): SuitCard[] {
  return [0, 1, 2, 3].flatMap((suit) =>
    Array.from({ length: 13 }, (_, index) => ({ suit, rank: index + 2 })),
  );
}

/** 108 cartas: um 0 e dois de cada valor por cor, mais oito curingas. */
export function colorDeck(): ColorCard[] {
  const cards: Omit<ColorCard, 'id'>[] = [];
  for (let color = 0; color < 4; color++) {
    cards.push({ color, value: '0' });
    for (const value of [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      'skip',
      'reverse',
      'draw2',
    ] as const)
      cards.push({ color, value }, { color, value });
    cards.push({ color: null, value: 'wild' }, { color: null, value: 'wild4' });
  }
  return cards.map((card, id) => ({ ...card, id }));
}
