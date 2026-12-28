/** Ofensas pesadas nos três idiomas, já sem acento. Só palavras inteiras, para não acertar nomes por engano. */
const RUDE = new Set(
  (
    'puta puto putas putos caralho porra buceta boceta cuzao arrombado viado viadinho traveco ' +
    'vagabunda estuprador estupro pedofilo crioulo retardado nazista hitler ' +
    'fuck fucker fucking motherfucker cunt bitch whore slut nigger nigga faggot fag retard rapist rape ' +
    'pedophile nazi kike tranny porn porno ' +
    'pendejo cabron maricon marica zorra polla verga chinga chingar violador pedofila'
  ).split(' '),
);
const LINK =
  /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|br|io|gg|me|ru|xyz|link|app|tv|co|info)\b\S*/giu;
const DIGITS: Readonly<Record<string, string>> = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  '@': 'a',
  $: 's',
};

const isRudeWord = (word: string) => {
  const simple = word
    .toLowerCase()
    .replace(/[013457@$]/g, (symbol) => DIGITS[symbol]!)
    .normalize('NFD')
    .replace(/[^a-z]/g, '');
  // `puuuta` também conta.
  return RUDE.has(simple) || RUDE.has(simple.replace(/(.)\1+/g, '$1'));
};

/** Nas salas públicas, onde ninguém se conhece: esconde ofensas e links. */
export const maskText = (text: string) =>
  text
    .replace(LINK, '•••')
    .split(' ')
    .map((word) => (isRudeWord(word) ? '•••' : word))
    .join(' ');

export const isRude = (name: string) => maskText(name) !== name;
