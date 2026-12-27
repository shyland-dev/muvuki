import type { Localized } from '@muvuki/shared';

/** Temas do Stop. Novos entram sempre no fim: a sala guarda pela posição os que já viu. */
export const STOP_TOPICS: readonly Localized<string>[] = [
  ['Nome de pessoa', 'First name', 'Nombre de persona'],
  ['Animal', 'Animal', 'Animal'],
  ['Comida', 'Food', 'Comida'],
  ['Cidade, estado ou país', 'City, state or country', 'Ciudad o país'],
  ['Objeto da casa', 'Thing in the house', 'Objeto de la casa'],
  ['Profissão', 'Job', 'Profesión'],
  ['Marca', 'Brand', 'Marca'],
  ['Filme ou série', 'Movie or show', 'Película o serie'],
  ['Cantor ou banda', 'Singer or band', 'Cantante o banda'],
  ['Parte do corpo', 'Body part', 'Parte del cuerpo'],
  ['Personagem', 'Character', 'Personaje'],
  ['Bebida', 'Drink', 'Bebida'],
  ['Esporte ou jogo', 'Sport or game', 'Deporte o juego'],
  ['Roupa ou acessório', 'Clothing or accessory', 'Ropa o accesorio'],
  ['Presente ruim', 'Bad gift', 'Mal regalo'],
  ['Algo que cheira mal', 'Something that stinks', 'Algo que huele mal'],
  ['Coisa que cabe no bolso', 'Something that fits in a pocket', 'Algo que cabe en el bolsillo'],
  ['Motivo para faltar', 'Reason to skip work', 'Motivo para faltar'],
  ['Algo que se vê na rua', 'Something you see on the street', 'Algo que se ve en la calle'],
  ['Coisa que dá medo', 'Something scary', 'Algo que da miedo'],
  ['Algo que as crianças adoram', 'Something kids love', 'Algo que les encanta a los niños'],
  ['Palavra de amor', 'Word of love', 'Palabra de amor'],
  ['Coisa que faz barulho', 'Something noisy', 'Algo que hace ruido'],
  ['Algo que se leva à praia', 'Something you take to the beach', 'Algo que se lleva a la playa'],
].map(([pt, en, es]) => ({ pt: pt!, en: en!, es: es! }));

/** Sem as letras que quase não começam palavras no idioma. */
export const STOP_LETTERS: Localized<readonly string[]> = {
  pt: [...'ABCDEFGLMNOPRSTV'],
  en: [...'ABCDEFGHLMNOPRSTW'],
  es: [...'ABCDEFGLMNOPRSTV'],
};
