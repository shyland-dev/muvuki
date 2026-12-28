import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { RANKING, type ClientMessage, type RoomView, type ServerMessage } from '@muvuki/shared';
import { QUESTIONS } from '../src/games/guess-questions.ts';
import { Hub } from '../src/hub.ts';
import { Profiles } from '../src/profiles.ts';
import { gainsOf } from '../src/ranking.ts';
import { TIMES } from '../src/room.ts';
import { createServer } from '../src/server.ts';

const keyOf = (letter: string) => letter.repeat(43);
const score = (playerId: string, points: number) => ({ playerId, points });
/** `r` é um robô; os outros têm o perfil do número. */
const profileOf = (id: string) => (id === 'r' ? null : Number(id));
const DAY = 86_400_000;

test('only people count, and only against each other', () => {
  const gains = gainsOf(
    [score('1', 90), score('2', 40), score('3', 0), score('r', 200)],
    profileOf,
    false,
  );
  assert.deepEqual(gains, [
    { profileId: 1, points: RANKING.played + 2 * RANKING.beaten + RANKING.won, won: true },
    { profileId: 2, points: RANKING.played + RANKING.beaten, won: false },
    { profileId: 3, points: 0, won: false },
  ]);
  assert.deepEqual(gainsOf([score('1', 90), score('r', 10)], profileOf, false), []);
  // O mesmo perfil em dois aparelhos não é adversário de si mesmo, nem conta duas vezes.
  const twice = gainsOf(
    [score('1', 90), score('2', 40), score('3', 10)],
    (id) => Math.min(Number(id), 2),
    false,
  );
  assert.deepEqual(
    twice.map(({ points }) => points),
    [RANKING.played + RANKING.beaten + RANKING.won, RANKING.played],
  );
  assert.deepEqual(
    gainsOf([score('a', 90), score('b', 10)], () => 1, false),
    [],
  );
});

test('a tie has no winner, and a team effort rewards everyone alike', () => {
  const tie = gainsOf([score('1', 50), score('2', 50)], profileOf, false);
  assert.deepEqual(
    tie.map(({ points, won }) => [points, won]),
    [
      [RANKING.played, false],
      [RANKING.played, false],
    ],
  );
  const coop = gainsOf([score('1', 80), score('2', 50)], profileOf, true);
  assert.deepEqual(
    coop.map(({ points, won }) => [points, won]),
    [
      [RANKING.played + RANKING.won, true],
      [RANKING.played + RANKING.won, true],
    ],
  );
});

test('the ranking has a daily limit, a month and all time', () => {
  const profiles = new Profiles();
  const now = Date.UTC(2026, 5, 20, 15);
  const [ana, bia, caio] = ['Ana', 'Bia', 'Caio'].map(
    (name, index) => profiles.identify(keyOf('abc'[index]!), name, 'fox', '1', now)!.id,
  );
  const add = (profileId: number, points: number, at: number) =>
    profiles.addMatch([{ profileId, points, won: true }], at);
  for (let index = 0; index < 30; index++) add(ana!, 10, now);
  add(bia!, 150, now - 40 * DAY);
  add(bia!, 150, now - 41 * DAY);
  add(bia!, 20, now);
  add(caio!, 20, now);
  const list = (period: 'month' | 'all') =>
    profiles.ranking(period, now).map(({ position, name, points }) => [position, name, points]);
  assert.deepEqual(list('month').slice(0, 1), [[1, 'Ana', RANKING.perDay]]);
  assert.deepEqual(
    list('month')
      .slice(1)
      .map(([position]) => position),
    [2, 2],
  );
  assert.deepEqual(list('all')[0], [1, 'Bia', 320]);
  const own = profiles.own(keyOf('c'), now)!;
  assert.equal(own.ranking.month?.position, 2);
  assert.equal(own.ranking.all?.position, 3);
  assert.equal(profiles.own(keyOf('z')), null);

  // Apagado o perfil, os pontos vão junto, e uma partida que terminar depois não o recria.
  assert.ok(profiles.remove(keyOf('a')));
  add(ana!, 10, now);
  assert.ok(!JSON.stringify(profiles.ranking('all', now)).includes('Ana'));
  assert.equal(profiles.remove(keyOf('a')), false);

  // Um ano sem uso, e o perfil some, mesmo sem reiniciar o servidor.
  const year = 365 * 24 * 3_600_000;
  profiles.prune(now + year - 1000);
  assert.ok(profiles.own(keyOf('b'), now));
  profiles.prune(now + 2 * year);
  assert.equal(profiles.own(keyOf('b'), now), null);
  profiles.close();
});

test('the api never shows a key and refuses a bad one', async () => {
  const { app } = await createServer({ trustProxy: false });
  const post = (url: string, payload: object) => app.inject({ method: 'POST', url, payload });
  assert.deepEqual((await app.inject('/api/ranking?period=nope')).json(), { entries: [] });
  assert.equal((await post('/api/profile/own', { key: 'short' })).statusCode, 400);
  assert.deepEqual((await post('/api/profile/own', { key: keyOf('a') })).json(), { profile: null });
  assert.deepEqual((await post('/api/profile/delete', { key: keyOf('a') })).json(), {
    deleted: false,
  });
  await app.close();
});

test('a match between people reaches the ranking, and one against robots does not', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.UTC(2026, 5, 20) });
  try {
    const profiles = new Profiles();
    const hub = new Hub(profiles);
    const enter = (message: ClientMessage) => {
      let room!: RoomView;
      const send = (update: ServerMessage) => {
        if (update.type === 'state') room = update.room;
      };
      const peer = { send, close: () => {} };
      const say = (next: ClientMessage) => assert.equal(hub.handle(peer, '1', next), null);
      say(message);
      return { say, room: () => room };
    };
    /** Uma partida inteira: só o primeiro responde, com a resposta certa. */
    const playGuess = (people: ReturnType<typeof enter>[]) => {
      const [first] = people;
      for (const { say } of people) say({ type: 'vote', choice: 'guess' });
      while (first!.room().phase !== 'playing')
        for (const { say } of people) say({ type: 'ready', ready: true });
      for (let step = 0; first!.room().phase === 'playing' && step < 1_000; step++) {
        const { game } = first!.room();
        if (game?.id === 'guess' && game.phase === 'answering' && game.yourGuess === null) {
          const { answer } = QUESTIONS.find(({ text }) => text.pt[0] === game.question)!;
          first!.say({ type: 'game.action', action: { type: 'guess', value: answer } });
        }
        mock.timers.tick(1_000);
      }
      assert.equal(first!.room().phase, 'results');
    };
    const ana = enter({ type: 'room.create', name: 'Ana', avatar: 'fox', key: keyOf('a') });
    ana.say({ type: 'host.robot', level: 0 });
    playGuess([ana]);
    assert.deepEqual(profiles.ranking('all'), []);

    const { code } = ana.room();
    const bia = enter({ type: 'player.join', code, name: 'Bia', avatar: 'panda', key: keyOf('b') });
    mock.timers.tick(TIMES.results);
    playGuess([ana, bia]);
    mock.timers.tick(60_000);
    const [best, ...others] = profiles.ranking('all');
    assert.deepEqual([best?.name, best?.wins, best?.matches], ['Ana', 1, 1]);
    assert.equal(best?.points, RANKING.played + RANKING.beaten + RANKING.won);
    assert.deepEqual(others, []);
    hub.closeAll('room_expired');
    profiles.close();
  } finally {
    mock.timers.reset();
  }
});

test('favorites belong to the profile, on any device, and go away with it', () => {
  const profiles = new Profiles();
  const hub = new Hub(profiles);
  const connect = () => {
    let favorites: readonly string[] | null = null;
    let code = '';
    const peer = {
      send: (update: ServerMessage) => {
        if (update.type === 'favorites') favorites = update.gameIds;
        if (update.type === 'welcome') code = update.code;
      },
      close: () => {},
    };
    return {
      say: (message: ClientMessage) => hub.handle(peer, '1', message),
      favorites: () => favorites,
      code: () => code,
    };
  };
  const [phone, tablet, guest] = [connect(), connect(), connect()];
  phone.say({ type: 'room.create', name: 'Ana', avatar: 'fox', key: keyOf('a') });
  assert.deepEqual(phone.favorites(), []);
  phone.say({ type: 'favorite', gameId: 'word', isFavorite: true });
  phone.say({ type: 'favorite', gameId: 'word', isFavorite: true });
  phone.say({ type: 'favorite', gameId: 'chess', isFavorite: true });
  assert.deepEqual([...phone.favorites()!].sort(), ['chess', 'word']);
  phone.say({ type: 'favorite', gameId: 'chess', isFavorite: false });
  assert.deepEqual(phone.favorites(), ['word']);

  // Outra sala, outro apelido e outro aparelho, com a mesma chave.
  tablet.say({ type: 'room.create', name: 'Aninha', avatar: 'bear', key: keyOf('a') });
  assert.deepEqual(tablet.favorites(), ['word']);
  assert.deepEqual(profiles.own(keyOf('a'))!.favorites, ['word']);

  // Sem perfil não há onde guardar.
  guest.say({ type: 'player.join', code: phone.code(), name: 'Bia', avatar: 'lion' });
  assert.equal(guest.say({ type: 'favorite', gameId: 'word', isFavorite: true }), null);
  assert.equal(guest.favorites(), null);

  // Apagado com a pessoa ainda na sala.
  assert.ok(profiles.remove(keyOf('a')));
  phone.say({ type: 'favorite', gameId: 'chess', isFavorite: true });
  assert.deepEqual(phone.favorites(), []);
  hub.closeAll('server_restart');
  profiles.close();
});
