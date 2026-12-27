const STORAGE_KEY = 'muvuki.key';
const LENGTH = 43;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let memory: string | null = null;

/** Segredo que só este aparelho tem: é ele que prova ao servidor de quem é o perfil. Nunca aparece na tela. */
export function deviceKey(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? memory;
    if (saved?.length === LENGTH) return saved;
  } catch {
    // Armazenamento bloqueado: o perfil dura só esta visita.
  }
  memory ??= Array.from(
    crypto.getRandomValues(new Uint8Array(LENGTH)),
    (byte) => ALPHABET[byte % ALPHABET.length],
  ).join('');
  try {
    localStorage.setItem(STORAGE_KEY, memory);
  } catch {
    // Idem.
  }
  return memory;
}
