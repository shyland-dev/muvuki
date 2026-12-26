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
import { Room, type Peer } from './room.ts';

/** Todas as salas do servidor, em memória. */
export class Hub {
  private readonly rooms = new Map<string, Room>();
  private readonly roomsPerIp = new Map<string, number>();
  private readonly membership = new Map<Peer, Room>();

  get roomCount(): number {
    return this.rooms.size;
  }

  handle(peer: Peer, ip: string, message: ClientMessage): ErrorCode | null {
    const current = this.membership.get(peer);
    if (current) return current.handle(peer, message);

    switch (message.type) {
      case 'screen.create': {
        const room = this.create(ip, message.language ?? 'pt');
        return typeof room === 'string' ? room : this.enter(peer, room, () => room.addScreen(peer));
      }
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

    const room = new Room(code, language, () => {
      this.rooms.delete(code);
      const left = (this.roomsPerIp.get(ip) ?? 1) - 1;
      if (left) this.roomsPerIp.set(ip, left);
      else this.roomsPerIp.delete(ip);
    });
    this.rooms.set(code, room);
    this.roomsPerIp.set(ip, owned + 1);
    return room;
  }
}
