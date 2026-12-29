import { randomInt } from 'node:crypto';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  LIMITS,
  type Avatar,
  type ClientMessage,
  type CloseReason,
  type ErrorCode,
  type GameId,
  type Language,
  type RoomAccess,
  type RoomListing,
} from '@muvuki/shared';
import { isRude } from './moderation.ts';
import { Profiles, type Profile } from './profiles.ts';
import type { MatchGain } from './ranking.ts';
import { Room, type Origin, type Peer, type RoomSnapshot } from './room.ts';

/** Quanto as salas paradas têm para ler o aviso antes da troca. Qualquer pessoa pode adiantar. */
const NOTICE_MS = 2 * 60_000;
/** De quanto em quanto confere se o aviso das salas mudou. */
const NOTICE_CHECK_MS = 1_000;
/** Sem a troca nesse tempo, ela falhou: as salas voltam ao normal. */
const UPDATE_MS = 30 * 60_000;
/** Salas guardadas há mais tempo que isso já não têm ninguém esperando. */
const SNAPSHOT_MS = 5 * 60_000;

export interface HubSnapshot {
  readonly savedAt: number;
  readonly rooms: readonly { readonly ip: string; readonly room: RoomSnapshot }[];
}

/** Senhas erradas antes de parar de conferir: por endereço e, contra quem troca de endereço, por sala. */
const TRIES = { ip: 10, room: 60 } as const;
const TRIES_MS = 10 * 60_000;

/** Todas as salas do servidor, em memória. */
export class Hub {
  private readonly rooms = new Map<string, Room>();
  private readonly roomsPerIp = new Map<string, number>();
  private readonly membership = new Map<Peer, Room>();
  private readonly owners = new Map<Room, string>();
  private readonly tries = new Map<string, { count: number; until: number }>();
  private readonly profiles: Profiles;
  private updateTimer: NodeJS.Timeout | undefined;
  /** Versão nova à espera: quando a troca pode acontecer e quando desistir dela. */
  private update: { dueAt: number; readonly expiresAt: number } | null = null;

  constructor(profiles = new Profiles()) {
    this.profiles = profiles;
  }

  get roomCount(): number {
    return this.rooms.size;
  }

  /** As salas que qualquer um pode encontrar: primeiro as com vaga e, entre elas, as mais cheias. */
  listRooms(): RoomListing[] {
    const rooms = [...this.rooms.values()].flatMap((room) => room.listing ?? []);
    const isFull = (room: RoomListing) => Number(room.players >= room.max);
    return rooms.sort((a, b) => isFull(a) - isFull(b) || b.players - a.players);
  }

  get playingCount(): number {
    return [...this.rooms.values()].filter((room) => room.isPlaying).length;
  }

  get isUpdating(): boolean {
    return this.update !== null;
  }

  /** Quantas salas seguram a troca: as que jogam e, durante a contagem, as que têm alguém lendo o aviso. */
  get holdingCount(): number {
    if (!this.updateMs()) return this.playingCount;
    return [...this.rooms.values()].filter((room) => room.isOccupied).length;
  }

  /** Há versão nova: avisa as salas. Quem publica espera `holdingCount` chegar a zero. */
  announceUpdate(): void {
    const now = Date.now();
    // Um segundo aviso não recomeça a contagem que as salas já veem.
    this.update = { dueAt: this.update?.dueAt ?? now + NOTICE_MS, expiresAt: now + UPDATE_MS };
    this.tellRooms();
    this.watchUpdate();
  }

  private readonly updateMs = (): number | null =>
    this.update && !this.playingCount ? Math.max(0, this.update.dueAt - Date.now()) : null;

  private tellRooms(): void {
    for (const room of this.rooms.values()) room.setUpdating(this.update && this.updateMs);
  }

  /** O fim da contagem e o das partidas de uma sala mudam o aviso de todas. */
  private watchUpdate(): void {
    clearTimeout(this.updateTimer);
    const before = this.noticeKind;
    this.updateTimer = setTimeout(() => {
      if (this.update && Date.now() >= this.update.expiresAt) this.update = null;
      if (this.noticeKind !== before) this.tellRooms();
      if (this.update) this.watchUpdate();
    }, NOTICE_CHECK_MS);
    this.updateTimer.unref();
  }

  private get noticeKind(): string | null {
    const ms = this.updateMs();
    return this.update && (ms === null ? 'waiting' : ms ? 'counting' : 'now');
  }

  /** Com alguma sala jogando, nada muda: a partida dela vale mais. */
  private hurryUpdate(): void {
    if (!this.update || !this.updateMs()) return;
    this.update.dueAt = Date.now();
    this.tellRooms();
    this.watchUpdate();
  }

  /** Para todas as salas e devolve o que o servidor novo precisa para continuá-las. */
  suspend(): HubSnapshot {
    clearTimeout(this.updateTimer);
    this.update = null;
    const rooms = [...this.rooms.values()].map((room) => ({
      ip: this.owners.get(room)!,
      room: room.suspend(),
    }));
    this.rooms.clear();
    return { savedAt: Date.now(), rooms };
  }

  restore({ savedAt, rooms }: HubSnapshot): void {
    if (Date.now() - savedAt > SNAPSHOT_MS) return;
    for (const { ip, room: saved } of rooms)
      this.open(saved.code, saved.language, ip).restore(saved);
  }

  handle(peer: Peer, ip: string, message: ClientMessage): ErrorCode | null {
    const current = this.membership.get(peer);
    if (current) {
      if (message.type === 'update.now') {
        this.hurryUpdate();
        return null;
      }
      if (message.type === 'favorite') {
        this.setFavorite(peer, current, message.gameId, message.isFavorite);
        return null;
      }
      const error =
        message.type === 'host.access'
          ? this.mayList(message.access, message.password, ip, current)
          : null;
      return error ?? current.handle(peer, message);
    }

    switch (message.type) {
      case 'screen.create':
      case 'room.create': {
        const access = message.type === 'room.create' ? (message.access ?? 'code') : 'code';
        const password = message.type === 'room.create' ? message.password : undefined;
        const refusal = this.mayList(access, password, ip);
        if (refusal) return refusal;
        if (message.type === 'room.create' && access !== 'code' && isRude(message.name))
          return 'rude_name';
        const room = this.create(ip, message.language ?? 'pt');
        if (typeof room === 'string') return room;
        room.setAccess(access, password);
        if (message.seen) room.remember(message.seen);
        if (message.house) room.loadHouse(message.house);
        return this.enter(peer, room, () =>
          message.type === 'screen.create'
            ? room.addScreen(peer, undefined, message.effects)
            : room.addPlayer(peer, message.name, message.avatar, this.originOf(message, ip)),
        );
      }
      case 'screen.watch':
        return this.enter(
          peer,
          this.rooms.get(message.code),
          (room) => this.admit(room, ip, message) ?? room.addViewer(peer),
        );
      case 'screen.join':
        return this.enter(
          peer,
          this.rooms.get(message.code),
          (room) => this.admit(room, ip, message) ?? room.addScreen(peer, message.token),
        );
      case 'player.join':
        return this.enter(
          peer,
          this.rooms.get(message.code),
          (room) =>
            this.admit(room, ip, message) ??
            room.addPlayer(peer, message.name, message.avatar, this.originOf(message, ip)),
        );
      case 'player.resume':
        return this.enter(peer, this.rooms.get(message.code), (room) =>
          room.resumePlayer(peer, message.token),
        );
      default:
        return 'invalid_message';
    }
  }

  disconnect(peer: Peer): void {
    const room = this.membership.get(peer);
    this.membership.delete(peer);
    room?.disconnect(peer);
  }

  closeAll(reason: CloseReason): void {
    for (const room of [...this.rooms.values()]) room.close(reason);
  }

  /** Sem o banco, a partida termina igual: só não conta no ranking. */
  private addMatch(gains: readonly MatchGain[]): void {
    try {
      this.profiles.addMatch(gains);
    } catch (error) {
      console.error('Could not save the ranking:', error);
    }
  }

  private originOf(
    { key, name, avatar }: { key?: string | undefined; name: string; avatar: Avatar },
    ip: string,
  ): Origin {
    let profile: Profile | null = null;
    try {
      profile = key ? this.profiles.identify(key, name, avatar, ip) : null;
    } catch (error) {
      // Sem o banco, ainda dá para jogar: só falta a etiqueta.
      console.error('Could not identify the profile:', error);
    }
    return { profile, ip };
  }

  /** Confere a senha da sala, contando as erradas. */
  private admit(
    room: Room,
    ip: string,
    { password, token }: { password?: string | undefined; token?: string | undefined },
  ): ErrorCode | null {
    if (room.access !== 'password' || (token && room.trusts(token))) return null;
    if (!password) return 'password_needed';
    const now = Date.now();
    for (const [key, { until }] of this.tries) if (until <= now) this.tries.delete(key);
    const keys = [`ip ${ip}`, `room ${room.code}`] as const;
    const counts = keys.map((key) => this.tries.get(key) ?? { count: 0, until: now + TRIES_MS });
    if (counts[0]!.count >= TRIES.ip || counts[1]!.count >= TRIES.room) return 'too_many_tries';
    if (room.checkPassword(password)) return null;
    for (const [index, key] of keys.entries()) {
      counts[index]!.count++;
      this.tries.set(key, counts[index]!);
    }
    return 'wrong_password';
  }

  /** Se a sala pode ir para a lista. `current`: a que já existe e está mudando. */
  private mayList(
    access: RoomAccess,
    password: string | undefined,
    ip: string,
    current?: Room,
  ): ErrorCode | null {
    if (access === 'password' && !password) return 'password_needed';
    if (access === 'code' || (current && current.access !== 'code')) return null;
    const listed = [...this.rooms.values()].filter((room) => room.access !== 'code');
    const own = listed.filter((room) => this.owners.get(room) === ip);
    return listed.length >= LIMITS.listedRooms || own.length >= LIMITS.listedRoomsPerIp
      ? 'list_full'
      : null;
  }

  private enter(
    peer: Peer,
    room: Room | undefined,
    join: (room: Room) => ErrorCode | null,
  ): ErrorCode | null {
    if (!room) return 'room_not_found';
    const error = join(room);
    if (error) return error;
    this.membership.set(peer, room);
    this.sendFavorites(peer, room);
    return null;
  }

  private setFavorite(peer: Peer, room: Room, gameId: GameId, isFavorite: boolean): void {
    const profile = room.profileOf(peer);
    if (!profile) return;
    try {
      this.profiles.setFavorite(profile.id, gameId, isFavorite);
    } catch (error) {
      console.error('Could not save the favorite:', error);
    }
    // Vai sempre a lista do banco: se não gravou, a estrela volta ao que era.
    this.sendFavorites(peer, room);
  }

  private sendFavorites(peer: Peer, room: Room): void {
    const profile = room.profileOf(peer);
    if (!profile) return;
    try {
      peer.send({ type: 'favorites', gameIds: this.profiles.favorites(profile.id) });
    } catch (error) {
      console.error('Could not read the favorites:', error);
    }
  }

  private create(ip: string, language: Language): Room | ErrorCode {
    if (this.rooms.size >= LIMITS.rooms) return 'server_full';
    const owned = this.roomsPerIp.get(ip) ?? 0;
    if (owned >= LIMITS.roomsPerIp) return 'too_many_rooms';

    let code: string;
    do
      code = Array.from(
        { length: CODE_LENGTH },
        () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
      ).join('');
    while (this.rooms.has(code));

    return this.open(code, language, ip);
  }

  private open(code: string, language: Language, ip: string): Room {
    const onEmpty = () => {
      this.rooms.delete(code);
      this.owners.delete(room);
      const left = (this.roomsPerIp.get(ip) ?? 1) - 1;
      if (left) this.roomsPerIp.set(ip, left);
      else this.roomsPerIp.delete(ip);
    };
    const room = new Room(code, language, onEmpty, (gains) => this.addMatch(gains));
    this.rooms.set(code, room);
    this.owners.set(room, ip);
    this.roomsPerIp.set(ip, (this.roomsPerIp.get(ip) ?? 0) + 1);
    if (this.update) room.setUpdating(this.updateMs);
    return room;
  }
}
