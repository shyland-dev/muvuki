import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

test('the ranking has a daily limit and starts again every month', () => {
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
  add(bia!, 150, now - 80 * DAY);
  add(bia!, 20, now);
  add(caio!, 20, now);
  const list = (period: 'month' | 'last' | 'all') =>
    profiles.ranking(period, now).map(({ position, name, points }) => [position, name, points]);
  assert.deepEqual(list('month').slice(0, 1), [[1, 'Ana', RANKING.perDay]]);
  assert.deepEqual(
    list('month')
      .slice(1)
      .map(([position]) => position),
    [2, 2],
  );
  assert.deepEqual(list('last'), [[1, 'Bia', 300]]);
  assert.deepEqual(list('all'), [
    [1, 'Bia', 470],
    [2, 'Ana', RANKING.perDay],
    [3, 'Caio', 20],
  ]);
  const own = profiles.own(keyOf('c'), now)!;
  assert.equal(own.ranking.all?.position, 3);
  assert.equal(own.ranking.month?.position, 2);
  assert.equal(own.ranking.last, null);
  assert.equal(profiles.own(keyOf('z')), null);

  // Apagado o perfil, os pontos vão junto, e uma partida que terminar depois não o recria.
  assert.ok(profiles.remove(keyOf('a')));
  add(ana!, 10, now);
  assert.ok(!JSON.stringify(profiles.ranking('month', now)).includes('Ana'));
  assert.equal(profiles.remove(keyOf('a')), false);

  // Um ano sem uso, e o perfil some, mesmo sem reiniciar o servidor.
  const year = 365 * 24 * 3_600_000;
  profiles.prune(now + year - 1000);
  assert.ok(profiles.own(keyOf('b'), now));
  profiles.prune(now + 2 * year);
  assert.equal(profiles.own(keyOf('b'), now), null);
  profiles.close();
});

test('the all-time ranking starts from zero once, and the old points stay out of it', () => {
  const folder = mkdtempSync(join(tmpdir(), 'muvuki-ranking-'));
  const file = join(folder, 'muvuki.db');
  const change = (sql: string) => {
    const db = new DatabaseSync(file);
    db.exec(sql);
    db.close();
  };
  try {
    const add = () => {
      const profiles = new Profiles(file);
      const { id } = profiles.identify(keyOf('a'), 'Ana', 'fox', '1')!;
      profiles.setFavorite(id, 'word', true);
      profiles.addMatch([{ profileId: id, points: 10, won: true }]);
      const [entry] = profiles.ranking('all');
      profiles.close();
      return entry?.points;
    };
    assert.equal(add(), 10);
    // Um banco de antes da troca.
    change('PRAGMA user_version = 0');
    const profiles = new Profiles(file);
    for (const period of ['month', 'last', 'all'] as const)
      assert.deepEqual(profiles.ranking(period), []);
    const own = profiles.own(keyOf('a'))!;
    assert.deepEqual([own.name, own.favorites, own.ranking.all], ['Ana', ['word'], null]);
    profiles.close();
    // Reiniciar o servidor não zera de novo.
    assert.equal(add(), 10);
    assert.equal(add(), 20);
    const db = new DatabaseSync(file);
    const old = db.prepare('SELECT points FROM ranking_before_all_time').all();
    assert.deepEqual(
      old.map(({ points }) => points),
      [10],
    );
    db.close();
    // Apagar o perfil apaga também os pontos guardados.
    const last = new Profiles(file);
    assert.ok(last.remove(keyOf('a')));
    last.close();
    const after = new DatabaseSync(file);
    assert.deepEqual(after.prepare('SELECT * FROM ranking_before_all_time').all(), []);
    after.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('a new name keeps the points, and two profiles of one person become one', () => {
  const profiles = new Profiles();
  const now = Date.UTC(2026, 0, 1, 15);
  const [phone, browser] = [keyOf('a'), keyOf('b')];
  const first = profiles.identify(phone, 'Ana', 'fox', '1', now)!;
  const second = profiles.identify(browser, 'Ana', 'fox', '1', now)!;
  const add = (profileId: number, points: number, at = now) =>
    profiles.addMatch([{ profileId, points, won: true }], at);
  add(first.id, 150);
  add(second.id, 150);
  // Em janeiro, o mês passado é dezembro do outro ano.
  add(second.id, 30, now - 2 * DAY);
  profiles.setFavorite(second.id, 'word', true);
  assert.equal(profiles.identify(phone, 'Aninha', 'bear', '1', now)!.id, first.id);
  assert.equal(profiles.ranking('month', now).length, 2);

  assert.ok(profiles.merge(browser, phone));
  const [only, ...others] = profiles.ranking('month', now);
  assert.deepEqual([only?.name, only?.points, only?.matches], ['Aninha', RANKING.perDay, 2]);
  assert.deepEqual(others, []);
  assert.equal(profiles.own(phone, now)!.ranking.last?.points, 30);
  assert.deepEqual(profiles.own(phone, now)!.favorites, ['word']);
  assert.equal(profiles.own(browser, now), null);
  assert.equal(profiles.merge(browser, phone), false);
  assert.equal(profiles.merge(phone, phone), false);
  profiles.close();
});

test('the server gives the key back to a browser that lost it', async () => {
  const { app } = await createServer({ trustProxy: false });
  const ask = (payload: object, cookie = '') =>
    app.inject({ method: 'POST', url: '/api/profile/device', payload, headers: { cookie } });
  assert.deepEqual((await ask({})).json(), { key: null });
  const saved = String((await ask({ key: keyOf('a') })).headers['set-cookie']);
  assert.match(saved, /HttpOnly; SameSite=Strict/);
  assert.deepEqual((await ask({}, saved.split(';')[0])).json(), { key: keyOf('a') });
  assert.deepEqual((await ask({}, 'muvuki_key=short')).json(), { key: null });
  const merge = { method: 'POST', url: '/api/profile/merge', payload: { from: 'x' } } as const;
  assert.equal((await app.inject(merge)).statusCode, 400);
  await app.close();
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
    assert.deepEqual(profiles.ranking('month'), []);

    const { code } = ana.room();
    const bia = enter({ type: 'player.join', code, name: 'Bia', avatar: 'panda', key: keyOf('b') });
    mock.timers.tick(TIMES.results);
    playGuess([ana, bia]);
    mock.timers.tick(60_000);
    const [best, ...others] = profiles.ranking('month');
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
