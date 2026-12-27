import { randomInt } from 'node:crypto';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  LIMITS,
  type ClientMessage,
  type CloseReason,
  type ErrorCode,
  type Language,
} from '@muvuki/shared';
import { Room, type Peer, type RoomSnapshot } from './room.ts';

/** Sem a troca nesse tempo, ela falhou: as salas voltam ao normal. */
const UPDATE_MS = 30 * 60_000;
/** Salas guardadas há mais tempo que isso já não têm ninguém esperando. */
const SNAPSHOT_MS = 5 * 60_000;

export interface HubSnapshot {
  readonly savedAt: number;
  readonly rooms: readonly { readonly ip: string; readonly room: RoomSnapshot }[];
}

/** Todas as salas do servidor, em memória. */
export class Hub {
  private readonly rooms = new Map<string, Room>();
  private readonly roomsPerIp = new Map<string, number>();
  private readonly membership = new Map<Peer, Room>();
  private readonly owners = new Map<Room, string>();
  private updateTimer: NodeJS.Timeout | undefined;

  get roomCount(): number {
    return this.rooms.size;
  }

  get playingCount(): number {
    return [...this.rooms.values()].filter((room) => room.isPlaying).length;
  }

  get isUpdating(): boolean {
    return this.updateTimer !== undefined;
  }

  /** Há versão nova: avisa as salas. Quem publica espera `playingCount` chegar a zero. */
  announceUpdate(): void {
    clearTimeout(this.updateTimer);
    this.updateTimer = setTimeout(() => {
      this.updateTimer = undefined;
      for (const room of this.rooms.values()) room.setUpdating(false);
    }, UPDATE_MS);
    this.updateTimer.unref();
    for (const room of this.rooms.values()) room.setUpdating(true);
  }

  /** Para todas as salas e devolve o que o servidor novo precisa para continuá-las. */
  suspend(): HubSnapshot {
    clearTimeout(this.updateTimer);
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
    if (current) return current.handle(peer, message);

    switch (message.type) {
      case 'screen.create':
      case 'room.create': {
        const room = this.create(ip, message.language ?? 'pt');
        if (typeof room === 'string') return room;
        if (message.seen) room.remember(message.seen);
        if (message.house) room.loadHouse(message.house);
        return this.enter(peer, room, () =>
          message.type === 'screen.create'
            ? room.addScreen(peer)
            : room.addPlayer(peer, message.name, message.avatar),
        );
      }
      case 'screen.watch':
        return this.enter(peer, this.rooms.get(message.code), (room) => room.addViewer(peer));
      case 'screen.join':
        return this.enter(peer, this.rooms.get(message.code), (room) =>
          room.addScreen(peer, message.token),
        );
      case 'player.join':
        return this.enter(peer, this.rooms.get(message.code), (room) =>
          room.addPlayer(peer, message.name, message.avatar),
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

  private enter(
    peer: Peer,
    room: Room | undefined,
    join: (room: Room) => ErrorCode | null,
  ): ErrorCode | null {
    if (!room) return 'room_not_found';
    const error = join(room);
    if (!error) this.membership.set(peer, room);
    return error;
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
    const room = new Room(code, language, () => {
      this.rooms.delete(code);
      this.owners.delete(room);
      const left = (this.roomsPerIp.get(ip) ?? 1) - 1;
      if (left) this.roomsPerIp.set(ip, left);
      else this.roomsPerIp.delete(ip);
    });
    this.rooms.set(code, room);
    this.owners.set(room, ip);
    this.roomsPerIp.set(ip, (this.roomsPerIp.get(ip) ?? 0) + 1);
    if (this.isUpdating) room.setUpdating(true);
    return room;
  }
}
