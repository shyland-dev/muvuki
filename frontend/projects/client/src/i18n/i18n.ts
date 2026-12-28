import { Injectable, computed, effect, inject, linkedSignal } from '@angular/core';
import {
  INKS,
  LANGUAGES,
  TAGS_OF,
  type GameId,
  type Language,
  type Localized,
} from '@muvuki/shared';
import { RoomSocket } from '../room-socket';
import { en } from './en';
import { es } from './es';
import { pt, type Messages } from './pt';

const STORAGE_KEY = 'muvuki.language';
const MESSAGES: Localized<Messages> = { pt, en, es };

/** Cada idioma no próprio idioma, para quem não entende o atual. */
export const LANGUAGE_NAMES: Localized<string> = {
  pt: 'Português',
  en: 'English',
  es: 'Español',
};

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Busca em todos os idiomas ao mesmo tempo, sem acentos. 2: o nome bate. 1: a descrição ou a categoria. 0: nada. */
export function matchGame(id: GameId, search: string): 0 | 1 | 2 {
  const words = plain(search).split(/\s+/);
  const has = (text: string) => words.every((word) => plain(text).includes(word));
  const messages = Object.values(MESSAGES);
  if (messages.some(({ games }) => has(games[id].name))) return 2;
  const about = messages.map(({ games, tags }) =>
    [games[id].name, games[id].description, ...TAGS_OF[id].map((tag) => tags[tag])].join(' '),
  );
  return about.some(has) ? 1 : 0;
}

/** Último idioma usado neste aparelho ou, na primeira visita, o do navegador. */
export function savedLanguage(): Language {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Armazenamento bloqueado: vale o idioma do navegador.
  }
  const wanted = (saved ?? navigator.language).slice(0, 2);
  return LANGUAGES.find((language) => language === wanted) ?? 'pt';
}

/** O idioma é da sala: o dono escolhe e todas as telas acompanham. */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly socket = inject(RoomSocket);
  /** Ao sair da sala, continua o idioma dela. */
  readonly language = linkedSignal<Language | undefined, Language>({
    source: () => this.socket.room()?.language,
    computation: (language, previous) => language ?? previous?.value ?? savedLanguage(),
  });
  readonly text = computed(() => MESSAGES[this.language()]);
  readonly inks = computed(() => INKS[this.language()]);

  constructor() {
    effect(() => {
      document.documentElement.lang = this.text().locale;
      if (!this.socket.room()) return;
      try {
        localStorage.setItem(STORAGE_KEY, this.language());
      } catch {
        // Armazenamento bloqueado: só não lembra na próxima visita.
      }
    });
  }

  number(value: number): string {
    // Até quatro dígitos vai sem separador: pode ser um ano.
    return value.toLocaleString(this.text().locale, { useGrouping: Math.abs(value) >= 10_000 });
  }

  /** Com sinal: errar pode tirar pontos. */
  signed(value: number): string {
    return `${value < 0 ? '−' : '+'}${Math.abs(value)}`;
  }

  /** Duas casas, para o desempate por velocidade ficar visível. */
  time(ms: number): string {
    const format = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return `${(ms / 1000).toLocaleString(this.text().locale, format)} s`;
  }

  /** Vírgula ou ponto: três casas exatas são milhar ("1.969", "1,969"); o resto é decimal. */
  parseNumber(text: string): number | null {
    const value = text.trim();
    const isGrouped = /^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(value);
    const plain = isGrouped ? value.replace(/[.,]/g, '') : value.replace(',', '.');
    return plain && Number.isFinite(Number(plain)) ? Number(plain) : null;
  }
}
