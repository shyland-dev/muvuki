import { createHash, randomInt } from 'node:crypto';
import { chmodSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  CODE_ALPHABET,
  GAMES,
  RANKING,
  RANKING_PERIODS,
  type Avatar,
  type GameId,
  type OwnProfile,
  type RankingEntry,
  type RankingPeriod,
} from '@muvuki/shared';
import { plain } from './games/game.ts';
import { maskText } from './moderation.ts';
import type { MatchGain } from './ranking.ts';

const TAG_LENGTH = 4;
/** Perfis novos por endereço em uma hora. Acima disso, a pessoa joga sem etiqueta. */
const NEW_PER_HOUR = 40;
const HOUR_MS = 3_600_000;
/** Perfil sem uso por esse tempo é apagado. */
const KEEP_MS = 365 * 24 * HOUR_MS;
/** Quantos aparecem no ranking. */
const TOP = 100;
/** O ranking é público e soma muitas linhas: a mesma resposta serve por um tempo. */
const CACHE_MS = 15_000;

/** O dia no horário de Brasília, como `2026-12-27`. */
const dayOf = (now: number) => new Date(now - 3 * HOUR_MS).toISOString().slice(0, 10);

/** Os dias do período, como `2026-12-*`. */
function daysOf(period: RankingPeriod, now: number): string {
  if (period === 'all') return '*';
  const month = new Date(`${dayOf(now).slice(0, 8)}01`);
  if (period === 'last') month.setUTCMonth(month.getUTCMonth() - 1);
  return `${month.toISOString().slice(0, 8)}*`;
}

/** Empatados dividem a posição. O parâmetro diz quais dias contam. */
const TOTALS = `
  SELECT profile_id, SUM(points) AS points, SUM(wins) AS wins, SUM(matches) AS matches,
    RANK() OVER (ORDER BY SUM(points) DESC) AS position
  FROM ranking WHERE day GLOB ? GROUP BY profile_id HAVING SUM(points) > 0
`;

const hashKey = (key: string) => createHash('sha256').update(key).digest('base64url');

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
  private readonly pruning: NodeJS.Timeout;
  private readonly cache = new Map<
    RankingPeriod,
    { readonly until: number; readonly entries: readonly RankingEntry[] }
  >();
  private readonly created = new Map<string, { count: number; until: number }>();

  constructor(file = ':memory:') {
    this.db = new DatabaseSync(file);
    if (file !== ':memory:') chmodSync(file, 0o600);
    // Uma queda de energia pode perder os últimos segundos, mas não estraga o arquivo. Poupa o cartão do Pi.
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
    `);
    this.startRanking();
    this.db.exec(`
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
      CREATE TABLE IF NOT EXISTS ranking (
        day TEXT NOT NULL,
        profile_id INTEGER NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
        points INTEGER NOT NULL,
        wins INTEGER NOT NULL,
        matches INTEGER NOT NULL,
        PRIMARY KEY (profile_id, day)
      ) STRICT, WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS favorites (
        profile_id INTEGER NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
        game TEXT NOT NULL,
        PRIMARY KEY (profile_id, game)
      ) STRICT, WITHOUT ROWID;
    `);
    this.prune();
    this.pruning = setInterval(() => this.prune(), 24 * HOUR_MS).unref();
  }

  /** O ranking de todos os tempos começou do zero. O de antes fica guardado, fora das contas. */
  private startRanking(): void {
    if (this.db.prepare('PRAGMA user_version').get()!['user_version'] !== 0) return;
    const hasOld = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'ranking'").get();
    this.db.exec(`
      BEGIN;
      ${hasOld ? 'ALTER TABLE ranking RENAME TO ranking_before_all_time;' : ''}
      PRAGMA user_version = 1;
      COMMIT;
    `);
  }

  /** Apaga os perfis parados há tempo demais. Todo dia, porque o servidor pode passar meses sem reiniciar. */
  prune(now = Date.now()): void {
    this.db.prepare('DELETE FROM profiles WHERE seen_at < ?').run(now - KEEP_MS);
  }

  /** O perfil desta chave, criado no primeiro uso. Nulo com perfis demais vindos do mesmo endereço. */
  identify(
    key: string,
    name: string,
    avatar: Avatar,
    ip: string,
    now = Date.now(),
  ): Profile | null {
    const keyHash = hashKey(key);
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

  /** Soma uma partida ao dia de cada um, até o teto. */
  addMatch(gains: readonly MatchGain[], now = Date.now()): void {
    const add = this.db.prepare(`
      INSERT INTO ranking (day, profile_id, points, wins, matches)
      SELECT ?, id, ?, ?, 1 FROM profiles WHERE id = ?
      ON CONFLICT (profile_id, day) DO UPDATE SET
        points = MIN(points + excluded.points, ${RANKING.perDay}),
        wins = wins + excluded.wins,
        matches = matches + 1
    `);
    this.db.exec('BEGIN');
    try {
      for (const { profileId, points, won } of gains)
        add.run(dayOf(now), Math.min(points, RANKING.perDay), Number(won), profileId);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    // O fim da partida mostra o ranking: ele já precisa contar esta.
    this.cache.clear();
  }

  ranking(period: RankingPeriod, now = Date.now()): readonly RankingEntry[] {
    const saved = this.cache.get(period);
    if (saved && saved.until > now) return saved.entries;
    const rows = this.db
      .prepare(
        `SELECT position, name, tag, avatar, points, wins, matches
         FROM (${TOTALS}) JOIN profiles ON id = profile_id
         ORDER BY position, seen_at DESC LIMIT ${TOP}`,
      )
      .all(daysOf(period, now)) as unknown as RankingEntry[];
    const entries = rows.map((row) => ({ ...row, name: maskText(row.name) }));
    this.cache.set(period, { until: now + CACHE_MS, entries });
    return entries;
  }

  /** O perfil desta chave, com as posições dele. Nulo se ela ainda não jogou. */
  own(key: string, now = Date.now()): OwnProfile | null {
    const profile = this.db
      .prepare('SELECT id, name, tag, avatar FROM profiles WHERE key_hash = ?')
      .get(hashKey(key)) as
      | {
          readonly id: number;
          readonly name: string;
          readonly tag: string;
          readonly avatar: Avatar;
        }
      | undefined;
    if (!profile) return null;
    const { id, name, tag, avatar } = profile;
    const entryOf = (period: RankingPeriod): RankingEntry | null => {
      const row = this.db
        .prepare(`SELECT position, points, wins, matches FROM (${TOTALS}) WHERE profile_id = ?`)
        .get(daysOf(period, now), id) as
        Pick<RankingEntry, 'position' | 'points' | 'wins' | 'matches'> | undefined;
      return row ? { ...row, name, tag, avatar } : null;
    };
    const ranking = Object.fromEntries(
      RANKING_PERIODS.map((period) => [period, entryOf(period)]),
    ) as OwnProfile['ranking'];
    return { name, tag, avatar, ranking, favorites: this.favorites(id) };
  }

  /** Na ordem do catálogo. Um jogo que saiu dele fica de fora. */
  favorites(profileId: number): readonly GameId[] {
    const rows = this.db
      .prepare('SELECT game FROM favorites WHERE profile_id = ?')
      .all(profileId) as unknown as readonly { readonly game: string }[];
    const saved = new Set(rows.map(({ game }) => game));
    return GAMES.filter(({ id }) => saved.has(id)).map(({ id }) => id);
  }

  setFavorite(profileId: number, game: GameId, isFavorite: boolean): void {
    this.db
      .prepare(
        // O perfil pode ter sido apagado com a pessoa ainda na sala.
        isFavorite
          ? 'INSERT OR IGNORE INTO favorites (profile_id, game) SELECT id, ? FROM profiles WHERE id = ?'
          : 'DELETE FROM favorites WHERE game = ? AND profile_id = ?',
      )
      .run(game, profileId);
  }

  /** Junta dois perfis da mesma pessoa: pontos e favoritos de `from` passam para `to`, e `from` some. */
  merge(from: string, to: string): boolean {
    const idOf = (key: string) =>
      this.db.prepare('SELECT id FROM profiles WHERE key_hash = ?').get(hashKey(key))?.['id'] as
        number | undefined;
    const [old, kept] = [idOf(from), idOf(to)];
    if (old === undefined || kept === undefined || old === kept) return false;
    this.db.exec('BEGIN');
    try {
      // O `WHERE` separa o `ON CONFLICT` do `SELECT`. O teto do dia vale para a soma.
      this.db
        .prepare(
          `INSERT INTO ranking (day, profile_id, points, wins, matches)
           SELECT day, ?, points, wins, matches FROM ranking WHERE profile_id = ?
           ON CONFLICT (profile_id, day) DO UPDATE SET
             points = MIN(points + excluded.points, ${RANKING.perDay}),
             wins = wins + excluded.wins,
             matches = matches + excluded.matches`,
        )
        .run(kept, old);
      this.db
        .prepare(
          'INSERT OR IGNORE INTO favorites (profile_id, game) SELECT ?, game FROM favorites WHERE profile_id = ?',
        )
        .run(kept, old);
      this.db.prepare('DELETE FROM profiles WHERE id = ?').run(old);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    this.cache.clear();
    return true;
  }

  /** Apaga o perfil e os pontos dele. */
  remove(key: string): boolean {
    this.cache.clear();
    return this.db.prepare('DELETE FROM profiles WHERE key_hash = ?').run(hashKey(key)).changes > 0;
  }

  close(): void {
    clearInterval(this.pruning);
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
