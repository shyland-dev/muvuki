import { askApi } from './api';

const STORAGE_KEY = 'muvuki.key';
const LENGTH = 43;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let memory: string | null = null;

export const isKey = (key: string) => /^[\w-]{43}$/.test(key);

/** Troca o perfil deste aparelho pelo de outro. */
export function adoptKey(key: string): void {
  memory = key;
  try {
    localStorage.setItem(STORAGE_KEY, key);
  } catch {
    // Armazenamento bloqueado: vale só nesta visita.
  }
  void askApi('profile/device', key).catch(() => null);
}

/** Segredo que só este aparelho tem: é ele que prova ao servidor de quem é o perfil. Nunca aparece na tela. */
export function deviceKey(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? memory;
    if (saved && isKey(saved)) return saved;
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

/**
 * Renova a cópia da chave que fica em um cookie ou, se o navegador apagou a daqui, recupera por ela.
 * Assim a pessoa não vira duas no ranking. Sem resposta, segue como antes.
 */
export async function restoreKey(): Promise<void> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const { key } = await askApi<{ key: string | null }>(
      'profile/device',
      saved && isKey(saved) ? { key: saved } : {},
    );
    // Quem entrou em uma sala enquanto isso já tem uma chave nova.
    if (key && !localStorage.getItem(STORAGE_KEY)) localStorage.setItem(STORAGE_KEY, key);
    else if (!key) await askApi('profile/device', deviceKey());
  } catch {
    // Sem rede ou com o armazenamento bloqueado: vale a chave desta visita.
  }
}
