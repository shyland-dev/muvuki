// Sair e voltar no meio da festa: da partida, da sala e com outro nome no mesmo aparelho.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import {
  GAMES,
  type ClientMessage,
  type GameId,
  type RoomView,
  type ServerMessage,
} from '@muvuki/shared';
import type { Profile } from '../src/profiles.ts';
import { Room, type Peer } from '../src/room.ts';

class Device implements Peer {
  room!: RoomView;
  token = '';
  isClosed = false;
  send(message: ServerMessage): void {
    if (message.type === 'welcome') this.token = message.token;
    if (message.type === 'state') this.room = message.room;
  }
  close(): void {
    this.isClosed = true;
  }
  say(message: ClientMessage) {
    return room.handle(this, message);
  }
}

let room: Room;
let screen: Device;
const profileOf = (id: number): Profile => ({ id, tag: `T${id}` }) as Profile;
const join = (name: string, id: number) => {
  const device = new Device();
  assert.equal(room.addPlayer(device, name, 'fox', { profile: profileOf(id), ip: '' }), null);
  return device;
};
const play = (gameId: GameId, people: Device[]) => {
  for (const person of people) person.say({ type: 'vote', choice: gameId });
  for (const person of people) person.say({ type: 'ready', ready: true });
  for (const person of people) person.say({ type: 'ready', ready: true });
  assert.equal(screen.room.phase, 'playing');
};
const nameOf = (id: string) => screen.room.players.find((player) => player.id === id)?.name;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  room = new Room('ABCD', 'pt', () => {});
  screen = new Device();
  room.addScreen(screen);
});
afterEach(() => {
  room.close('server_restart');
  mock.timers.reset();
});

/** Uma rodada de reflexo: só `winner` toca, e a rodada acaba no tempo. */
const tapRound = (round: number, winner: Device) => {
  mock.timers.tick(6_000);
  winner.say({ type: 'game.action', action: { type: 'tap', round, reactionMs: 200 } });
  for (let second = 0; second < 30; second++) {
    const game = screen.room.game;
    if (game?.id !== 'reflex' || game.round !== round) return;
    mock.timers.tick(1_000);
  }
};

test('leaving the match keeps the seat in the room, and coming back plays on', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const [ana, bia] = people as [Device, Device];
  play('reflex', people);
  tapRound(1, bia);
  bia.say({ type: 'match.sit', isOut: true });
  assert.equal(screen.room.phase, 'playing');
  assert.equal(bia.isClosed, false);
  assert.equal(bia.room.players[1]!.sitsOut, true);
  // Fora da partida, os toques não contam.
  tapRound(2, bia);
  const points = () =>
    screen.room
      .match!.points.find(({ playerId }) => playerId === bia.room.you)!
      .parts.reduce((sum, part) => sum + part.points, 0);
  const before = points();
  assert.ok(before > 0);
  bia.say({ type: 'match.sit', isOut: false });
  tapRound(3, bia);
  assert.ok(points() > before);
  // A próxima partida começa com todos.
  bia.say({ type: 'match.sit', isOut: true });
  ana.say({ type: 'host.lobby' });
  assert.ok(screen.room.players.every((player) => !player.sitsOut));
});

test('who leaves the room keeps the points and takes the seat back with another name', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const [ana, bia] = people as [Device, Device];
  play('reflex', people);
  tapRound(1, bia);
  const { you } = bia.room;
  bia.say({ type: 'player.leave' });
  assert.equal(bia.isClosed, true);
  assert.equal(screen.room.phase, 'playing');
  assert.equal(screen.room.players.length, 2);
  assert.deepEqual(
    screen.room.former.map(({ name }) => name),
    ['Bia'],
  );
  const back = join('Beatriz', 2);
  assert.equal(back.room.you, you);
  assert.equal(nameOf(you!), 'Beatriz');
  assert.equal(screen.room.former.length, 0);
  for (let round = 2; round <= 5; round++) tapRound(round, ana);
  assert.equal(screen.room.phase, 'results');
  const score = (name: string) => screen.room.players.find((player) => player.name === name)!.score;
  assert.ok(score('Beatriz') > 0);
  // Trocar de nome no salão também não perde o placar.
  ana.say({ type: 'host.lobby' });
  const points = score('Beatriz');
  back.say({ type: 'player.leave' });
  assert.equal(screen.room.former.length, 0);
  join('Bi', 2);
  assert.equal(score('Bi'), points);
});

test('leaving in the middle records the points and does not restart the others', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const [ana, bia] = people as [Device, Device];
  play('reflex', people);
  tapRound(1, bia);
  bia.say({ type: 'player.leave' });
  for (let round = 2; round <= 5; round++) tapRound(round, ana);
  assert.equal(screen.room.results!.endedEarly, false);
  const [record] = screen.room.history;
  assert.ok(record!.scores.find(({ name }) => name === 'Bia')!.points > 0);
  ana.say({ type: 'host.lobby' });
  assert.ok(screen.room.players.find(({ name }) => name === 'Ana')!.score > 0);
  // A sala guardada em uma troca de versão continua lembrando quem saiu.
  const saved = JSON.parse(JSON.stringify(room.suspend()));
  room = new Room('ABCD', 'pt', () => {});
  room.restore(saved);
  screen = new Device();
  room.addScreen(screen);
  assert.ok(screen.room.players.find(({ name }) => name === 'Ana')!.score > 0);
  join('Bia', 2);
  assert.ok(screen.room.players.find(({ name }) => name === 'Bia')!.score > 0);
});

test('below the minimum, or with robots only, the match ends with the points so far', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const [ana, bia, caio] = people as [Device, Device, Device];
  play('impostor', people);
  caio.say({ type: 'match.sit', isOut: true });
  assert.equal(screen.room.phase, 'results');
  assert.equal(screen.room.results!.endedEarly, true);
  ana.say({ type: 'host.lobby' });
  for (const person of [bia, caio]) person.say({ type: 'player.leave' });
  ana.say({ type: 'host.robot', level: 1 });
  ana.say({ type: 'host.robot', level: 1 });
  play('ludo', [ana]);
  ana.say({ type: 'match.sit', isOut: true });
  assert.equal(screen.room.phase, 'results');
});

test('a dropped seat that expired comes back with the saved session', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const bia = people[1]!;
  play('reflex', people);
  const { you } = bia.room;
  room.disconnect(bia);
  mock.timers.tick(121_000);
  assert.ok(!screen.room.players.some(({ id }) => id === you));
  const back = new Device();
  assert.equal(room.resumePlayer(back, bia.token), null);
  assert.equal(back.room.you, you);
});

/** De quem a tela diz que é a vez, em qualquer jogo. */
const turnsOf = (view: RoomView['game']): string[] => {
  const game = view as unknown as {
    phase: string;
    turn?: unknown;
    boards?: { players?: string[]; turn?: number; result?: unknown }[];
    tables?: { turn?: string | null; seats?: unknown }[];
  };
  if (!game || game.phase === 'reveal' || game.phase === 'over') return [];
  const boards = (game.boards ?? []).flatMap((board) =>
    board.players && board.result === null ? board.players[board.turn!]! : [],
  );
  const tables = (game.tables ?? []).map((table) => table.turn);
  return [game.turn, ...boards, ...tables].filter((id): id is string => typeof id === 'string');
};

test('no game waits for the turn of who left, and every game goes on to the end', () => {
  const people = [1, 2, 3, 4, 5, 6].map((id) => join(`P${id}`, id));
  const [host, first, second] = people as [Device, Device, Device];
  for (const index of [1, 2, 3])
    host.say({
      type: 'host.addQuestion',
      question: { question: `Pergunta ${index}`, right: 'a', wrong: ['b', 'c', 'd'] },
    });
  const slow = new Set<GameId>();
  const stuck: GameId[] = [];
  for (const { id, minPlayers } of GAMES) {
    play(id, people);
    first.say({ type: 'match.sit', isOut: true });
    // Quem sai no meio também não pode travar.
    const waited = new Map<string, number>();
    let step: number | null = null;
    for (let tick = 0; tick < 4_800 && screen.room.phase === 'playing'; tick++) {
      if (tick === 20) second.say({ type: 'match.sit', isOut: true });
      mock.timers.tick(500);
      const { game } = screen.room;
      const turns = turnsOf(game);
      // Cada jogada recomeça a conta: quando os outros passam, a vez volta para a mesma pessoa.
      const next = game && 'step' in game ? game.step : null;
      if (next !== step) waited.clear();
      step = next;
      for (const { room } of tick < 20 ? [first] : [first, second]) {
        const count = turns.includes(room.you!) ? (waited.get(room.you!) ?? 0) + 1 : 0;
        waited.set(room.you!, count);
        if (count > 5) slow.add(id);
      }
    }
    if (screen.room.phase === 'playing') stuck.push(id);
    if (screen.room.phase === 'results' && minPlayers <= 4)
      assert.equal(screen.room.results!.endedEarly, false, id);
    host.say({ type: 'host.lobby' });
  }
  assert.deepEqual([...slow], []);
  assert.deepEqual(stuck, []);
});

test('who comes back after the match has no old vote', () => {
  const people = [join('Ana', 1), join('Bia', 2), join('Caio', 3)];
  const [ana, bia, caio] = people as [Device, Device, Device];
  play('likely', people);
  bia.say({ type: 'player.leave' });
  caio.say({ type: 'player.leave' });
  assert.equal(screen.room.phase, 'results');
  ana.say({ type: 'host.lobby' });
  assert.equal(screen.room.phase, 'lobby');
  join('Bia', 2);
  assert.equal(screen.room.players.find(({ name }) => name === 'Bia')?.vote, null);
});
