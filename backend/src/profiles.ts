import { createHash, randomInt } from 'node:crypto';
import { chmodSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { CODE_ALPHABET, type Avatar } from '@muvuki/shared';
import { plain } from './games/game.ts';

const TAG_LENGTH = 4;
/** Perfis novos por endereço em uma hora. Acima disso, a pessoa joga sem etiqueta. */
const NEW_PER_HOUR = 40;
const HOUR_MS = 3_600_000;
/** Perfil sem uso por esse tempo é apagado. */
const KEEP_MS = 365 * 24 * HOUR_MS;

export interface Profile {
  readonly id: number;
  readonly tag: string;
}

/**
 * Quem é quem, sem senha nem e-mail: o aparelho guarda uma chave secreta e o banco, só o resumo dela.
 * O apelido pode repetir. O par apelido e etiqueta, nunca.
 */
export class Profiles {
  private readonly db: DatabaseSync;
  private readonly created = new Map<string, { count: number; until: number }>();

  constructor(file = ':memory:') {
    this.db = new DatabaseSync(file);
    if (file !== ':memory:') chmodSync(file, 0o600);
    // Uma queda de energia pode perder os últimos segundos, mas não estraga o arquivo. Poupa o cartão do Pi.
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS profiles (
        id INTEGER PRIMARY KEY,
        key_hash TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        name_key TEXT NOT NULL,
        tag TEXT NOT NULL,
        avatar TEXT NOT NULL,
        seen_at INTEGER NOT NULL,
        UNIQUE (name_key, tag)
      ) STRICT;
    `);
    this.db.prepare('DELETE FROM profiles WHERE seen_at < ?').run(Date.now() - KEEP_MS);
  }

  /** O perfil desta chave, criado no primeiro uso. Nulo com perfis demais vindos do mesmo endereço. */
  identify(
    key: string,
    name: string,
    avatar: Avatar,
    ip: string,
    now = Date.now(),
  ): Profile | null {
    const keyHash = createHash('sha256').update(key).digest('base64url');
    // Um apelido só de símbolos não sobra nada em `plain`.
    const nameKey = plain(name) || name;
    const known = this.db
      .prepare('SELECT id, tag, name_key AS nameKey FROM profiles WHERE key_hash = ?')
      .get(keyHash) as (Profile & { readonly nameKey: string }) | undefined;
    if (known) {
      const keeps = known.nameKey === nameKey || !this.isTaken(nameKey, known.tag);
      const tag = keeps ? known.tag : this.freeTag(nameKey);
      this.db
        .prepare(
          'UPDATE profiles SET name = ?, name_key = ?, tag = ?, avatar = ?, seen_at = ? WHERE id = ?',
        )
        .run(name, nameKey, tag, avatar, now, known.id);
      return { id: known.id, tag };
    }
    if (!this.mayCreate(ip, now)) return null;
    const tag = this.freeTag(nameKey);
    const { lastInsertRowid } = this.db
      .prepare(
        'INSERT INTO profiles (key_hash, name, name_key, tag, avatar, seen_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(keyHash, name, nameKey, tag, avatar, now);
    return { id: Number(lastInsertRowid), tag };
  }

  close(): void {
    this.db.close();
  }

  private isTaken(nameKey: string, tag: string): boolean {
    return !!this.db
      .prepare('SELECT 1 FROM profiles WHERE name_key = ? AND tag = ?')
      .get(nameKey, tag);
  }

  private freeTag(nameKey: string): string {
    let tag: string;
    do
      tag = Array.from(
        { length: TAG_LENGTH },
        () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
      ).join('');
    while (this.isTaken(nameKey, tag));
    return tag;
  }

  private mayCreate(ip: string, now: number): boolean {
    for (const [address, { until }] of this.created) if (until <= now) this.created.delete(address);
    const used = this.created.get(ip) ?? { count: 0, until: now + HOUR_MS };
    if (used.count >= NEW_PER_HOUR) return false;
    used.count++;
    this.created.set(ip, used);
    return true;
  }
}
