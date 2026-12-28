import { AVATARS, type Avatar } from '@muvuki/shared';

const PERSON_KEY = 'muvuki.profile';

/** Apelido e avatar da última vez. */
export interface Person {
  readonly name: string;
  readonly avatar: Avatar;
}

export function loadPerson(): Person | null {
  try {
    const person = JSON.parse(localStorage.getItem(PERSON_KEY) ?? 'null') as Person | null;
    return person && AVATARS.includes(person.avatar) ? person : null;
  } catch {
    return null;
  }
}

export function savePerson({ name, avatar }: Person): void {
  try {
    localStorage.setItem(PERSON_KEY, JSON.stringify({ name, avatar }));
  } catch {
    // Armazenamento bloqueado: só não lembra do apelido na próxima vez.
  }
}
