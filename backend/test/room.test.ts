import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type {
  ClientMessage,
  CloseReason,
  ErrorCode,
  ImpostorView,
  RoomView,
  ServerMessage,
} from '@muvuki/shared';
import { LIMITS } from '@muvuki/shared';
import { Hub } from '../src/hub.ts';
import { TIMES, type Peer } from '../src/room.ts';

class FakePeer implements Peer {
  code = '';
  token = '';
  room!: RoomView;
  closed: CloseReason | null = null;
  readonly log: ServerMessage[] = [];
  private readonly hub: Hub;
  private readonly ip: string;
  constructor(hub: Hub, ip = '10.0.0.1') {
    this.hub = hub;
    this.ip = ip;
  }
  send(message: ServerMessage): void {
    this.log.push(message);
    if (message.type === 'welcome') ({ code: this.code, token: this.token } = message);
    if (message.type === 'state') this.room = message.room;
  }
  close(reason: CloseReason): void {
    this.closed = reason;
    this.hub.disconnect(this);
  }
  say(message: ClientMessage): ErrorCode | null {
    return this.hub.handle(this, this.ip, message);
  }
  drop(): void {
    this.hub.disconnect(this);
  }
}

let hub: Hub;
let screen: FakePeer;

const join = (name: string) => {
  const peer = new FakePeer(hub);
  assert.equal(peer.say({ type: 'player.join', code: screen.code, name, avatar: 'fox' }), null);
  return peer;
};
const play = (gameId: 'guess' | 'impostor' | 'reflex', players: FakePeer[]) => {
  for (const player of players) player.say({ type: 'vote', gameId });
  for (const player of players) player.say({ type: 'ready', ready: true });
  assert.equal(screen.room.phase, 'playing');
};

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  hub = new Hub();
  screen = new FakePeer(hub);
  assert.equal(screen.say({ type: 'screen.create' }), null);
});
afterEach(() => {
  hub.closeAll('server_restart');
  mock.timers.reset();
});

test('the first player becomes host and names are unique', () => {
  const ana = join('Ana');
  assert.equal(ana.room.players[0]?.host, true);
  const other = new FakePeer(hub);
  assert.equal(
    other.say({ type: 'player.join', code: screen.code, name: 'ANA', avatar: 'fox' }),
    'name_taken',
  );
});

test('room, screen and per-IP limits', () => {
  for (let index = 0; index < LIMITS.playersPerRoom; index++) join(`P${index}`);
  const extra = new FakePeer(hub);
  assert.equal(
    extra.say({ type: 'player.join', code: screen.code, name: 'X', avatar: 'fox' }),
    'room_full',
  );
  for (let index = 1; index < LIMITS.screensPerRoom; index++) {
    assert.equal(new FakePeer(hub).say({ type: 'screen.join', code: screen.code }), null);
  }
  assert.equal(new FakePeer(hub).say({ type: 'screen.join', code: screen.code }), 'screens_full');
  for (let index = 1; index < LIMITS.roomsPerIp; index++)
    assert.equal(new FakePeer(hub).say({ type: 'screen.create' }), null);
  assert.equal(new FakePeer(hub).say({ type: 'screen.create' }), 'too_many_rooms');
});

test('the server stops at the room limit and frees expired rooms', () => {
  for (let index = 1; index < LIMITS.rooms; index++)
    assert.equal(new FakePeer(hub, `ip${index}`).say({ type: 'screen.create' }), null);
  assert.equal(new FakePeer(hub, 'late').say({ type: 'screen.create' }), 'server_full');
  mock.timers.tick(TIMES.empty);
  assert.equal(hub.roomCount, 0);
  assert.equal(screen.closed, 'room_expired');
});

test('a dropped player keeps the seat, and the host role moves on', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  ana.drop();
  mock.timers.tick(TIMES.host);
  assert.equal(bia.room.players.find((player) => player.host)?.name, 'Bia');
  const back = new FakePeer(hub);
  assert.equal(back.say({ type: 'player.resume', code: screen.code, token: ana.token }), null);
  assert.equal(back.room.players.length, 2);
  back.drop();
  mock.timers.tick(TIMES.seat);
  assert.equal(bia.room.players.length, 1);
  assert.equal(
    new FakePeer(hub).say({ type: 'player.resume', code: screen.code, token: ana.token }),
    'session_expired',
  );
});

test('only the host kicks, and the host vote breaks ties', () => {
  const ana = join('Ana');
  const bia = join('Bia');
  bia.say({ type: 'host.kick', playerId: ana.room.you! });
  assert.equal(ana.closed, null);
  bia.say({ type: 'vote', gameId: 'guess' });
  ana.say({ type: 'vote', gameId: 'reflex' });
  assert.equal(screen.room.selectedGame, 'reflex');
  ana.say({ type: 'host.kick', playerId: bia.room.you! });
  assert.equal(bia.closed, 'kicked');
  assert.equal(screen.room.players.length, 1);
});

test('a game that needs more players cannot start', () => {
  const ana = join('Ana');
  ana.say({ type: 'vote', gameId: 'impostor' });
  ana.say({ type: 'ready', ready: true });
  assert.equal(screen.room.phase, 'lobby');
});

test('guess: solo game runs to the end and scores', () => {
  const ana = join('Ana');
  play('guess', [ana]);
  for (let round = 1; round <= 5; round++) {
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.round, round);
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.result, null);
    ana.say({ type: 'game.action', action: { type: 'guess', value: 100 } });
    assert.equal(ana.room.game?.id === 'guess' && ana.room.game.phase, 'reveal');
    mock.timers.tick(9_000);
  }
  assert.equal(ana.room.phase, 'results');
  assert.equal(ana.room.players[0]?.score, ana.room.results?.scores[0]?.points);
  mock.timers.tick(TIMES.results);
  assert.equal(ana.room.phase, 'lobby');
});

test('guess: other guesses stay hidden until the reveal', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('guess', [ana, bia]);
  ana.say({ type: 'game.action', action: { type: 'guess', value: 424242 } });
  assert.ok(!JSON.stringify([bia.room, screen.room]).includes('424242'));
  bia.say({ type: 'game.action', action: { type: 'guess', value: 1 } });
  assert.ok(JSON.stringify(screen.room).includes('424242'));
});

test('reflex: early taps score nothing and the wait time is not revealed', () => {
  const [ana, bia] = [join('Ana'), join('Bia')];
  play('reflex', [ana, bia]);
  assert.equal(ana.room.game?.remainingMs, null);
  ana.say({ type: 'game.action', action: { type: 'tap', round: 1, reactionMs: 200 } });
  mock.timers.tick(6_000);
  bia.say({ type: 'game.action', action: { type: 'tap', round: 1, reactionMs: 250 } });
  const game = screen.room.game;
  assert.ok(game?.id === 'reflex' && game.result);
  assert.deepEqual(
    game.result.map((entry) => [entry.falseStart, entry.points]),
    [
      [false, 105],
      [true, 0],
    ],
  );
});

const impostorGame = (peer: FakePeer) => peer.room.game as ImpostorView;

test('impostor: the word never reaches the TV or the impostor before the end', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('impostor', players);
  const crew = players.filter((player) => !impostorGame(player).secret?.impostor);
  const impostor = players.find((player) => impostorGame(player).secret?.impostor)!;
  assert.equal(crew.length, 2);
  const word = impostorGame(crew[0]!).secret!.word!;
  const late = join('Tarde');
  assert.equal(impostorGame(late).secret, null);

  for (const player of players) player.say({ type: 'game.action', action: { type: 'seen' } });
  while (impostorGame(screen).phase === 'clues') {
    const current = players.find((player) => player.room.you === impostorGame(screen).turn)!;
    if (current !== impostor) {
      assert.equal(
        current.say({
          type: 'game.action',
          action: { type: 'clue', text: `é ${word.toUpperCase()}` },
        }),
        'clue_reveals_word',
      );
    }
    current.say({ type: 'game.action', action: { type: 'clue', text: 'dica' } });
  }
  for (const player of players) player.say({ type: 'game.action', action: { type: 'seen' } });
  for (const player of crew)
    player.say({ type: 'game.action', action: { type: 'accuse', playerId: impostor.room.you! } });
  impostor.say({ type: 'game.action', action: { type: 'accuse', playerId: crew[0]!.room.you! } });
  assert.equal(impostorGame(screen).phase, 'lastChance');
  assert.equal(impostorGame(screen).options, null);
  assert.ok(impostorGame(impostor).options?.includes(word));
  assert.ok(!JSON.stringify([...screen.log, ...late.log]).includes(word));

  impostor.say({
    type: 'game.action',
    action: {
      type: 'word',
      word: impostorGame(impostor).options!.find((option) => option !== word)!,
    },
  });
  const result = impostorGame(screen).result!;
  assert.equal(result.caught, true);
  assert.deepEqual(
    result.entries.map((entry) => entry.points),
    [150, 150, 0],
  );
});

test('impostor: a dropped player does not stall the game', () => {
  const players = [join('Ana'), join('Bia'), join('Caio')];
  play('impostor', players);
  players[2]!.drop();
  for (const player of players.slice(0, 2))
    player.say({ type: 'game.action', action: { type: 'seen' } });
  assert.equal(impostorGame(screen).phase, 'clues');
  mock.timers.tick(35_000);
  mock.timers.tick(35_000);
  assert.equal(impostorGame(screen).phase, 'discussion');
});
