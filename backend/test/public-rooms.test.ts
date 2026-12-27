import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { LIMITS, type RoomView, type ServerMessage } from '@muvuki/shared';
import { Hub } from '../src/hub.ts';
import { isRude, maskText } from '../src/moderation.ts';
import { Profiles } from '../src/profiles.ts';

const keyOf = (letter: string) => letter.repeat(43);

function guest(hub: Hub, ip: string) {
  const messages: ServerMessage[] = [];
  const peer = { send: (message: ServerMessage) => void messages.push(message), close: () => {} };
  const send = (message: Parameters<Hub['handle']>[2]) => hub.handle(peer, ip, message);
  const last = <T extends ServerMessage['type']>(type: T) =>
    messages.findLast((message) => message.type === type) as Extract<ServerMessage, { type: T }>;
  return {
    peer,
    send,
    last,
    room: (): RoomView => last('state').room,
    create: (extra: object = {}, name = 'Ana') =>
      send({ type: 'room.create', name, avatar: 'fox', key: keyOf('a'), ...extra }),
    join: (code: string, name: string, extra: object = {}) =>
      send({ type: 'player.join', code, name, avatar: 'panda', ...extra }),
  };
}

test('profiles keep the tag, and nobody else gets it', () => {
  const profiles = new Profiles();
  const ana = profiles.identify(keyOf('a'), 'Ana', 'fox', '1')!;
  assert.match(ana.tag, /^[A-Z2-9]{4}$/);
  assert.deepEqual(profiles.identify(keyOf('a'), 'ANÁ', 'panda', '2'), ana);
  const other = profiles.identify(keyOf('b'), 'ana', 'fox', '1')!;
  assert.notEqual(other.id, ana.id);
  assert.notEqual(other.tag, ana.tag);
  // Trocar de apelido não troca de perfil.
  assert.equal(profiles.identify(keyOf('a'), 'Bia', 'fox', '1')!.id, ana.id);
  let made = 0;
  while (profiles.identify(`${made}`.padEnd(43, 'x'), 'Bot', 'fox', '9')) made++;
  assert.equal(made, 40);
  assert.ok(profiles.identify(keyOf('a'), 'Bia', 'fox', '9'));
  profiles.close();
});

test('profiles survive a restart', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'muvuki-data-'));
  try {
    const file = join(folder, 'muvuki.db');
    const before = new Profiles(file);
    const ana = before.identify(keyOf('a'), 'Ana', 'fox', '1');
    before.close();
    const after = new Profiles(file);
    assert.deepEqual(after.identify(keyOf('a'), 'Ana', 'fox', '1'), ana);
    after.close();
  } finally {
    await rm(folder, { recursive: true });
  }
});

test('only listed rooms appear, without secrets', () => {
  const hub = new Hub();
  const [friends, open, locked] = [guest(hub, '1'), guest(hub, '2'), guest(hub, '3')];
  friends.create();
  open.create({ access: 'public' }, 'Bia');
  assert.equal(locked.create({ access: 'password' }), 'password_needed');
  assert.equal(locked.create({ access: 'password', password: 'bolo de fubá' }, 'Caio'), null);
  const rooms = hub.listRooms();
  assert.deepEqual(rooms.map(({ host, access }) => [host.name, access]).sort(), [
    ['Bia', 'public'],
    ['Caio', 'password'],
  ]);
  assert.ok(!JSON.stringify([rooms, locked.room()]).includes('fubá'));
  // Sem ninguém conectado, a sala sai da lista.
  hub.disconnect(open.peer);
  assert.equal(hub.listRooms().length, 1);
  hub.closeAll('room_expired');
});

test('a locked room asks everyone for the password, and stops guessing', () => {
  const hub = new Hub();
  const host = guest(hub, '1');
  host.create({ access: 'password', password: 'segredo' });
  const { code } = host.room();
  const bia = guest(hub, '2');
  assert.equal(bia.join(code, 'Bia'), 'password_needed');
  assert.equal(bia.join(code, 'Bia', { password: 'errada' }), 'wrong_password');
  assert.equal(bia.join(code, 'Bia', { password: 'segredo' }), null);
  assert.equal(guest(hub, '4').send({ type: 'screen.watch', code }), 'password_needed');
  assert.equal(guest(hub, '4').send({ type: 'screen.join', code }), 'password_needed');
  const { token } = bia.last('welcome');
  assert.equal(guest(hub, '2').send({ type: 'screen.watch', code, token }), null);
  // A tela que já mostrou a sala volta sem a senha, mesmo depois de cair.
  const screen = guest(hub, '4');
  assert.equal(screen.send({ type: 'screen.join', code, password: 'segredo' }), null);
  const known = screen.last('welcome').token;
  hub.disconnect(screen.peer);
  assert.equal(guest(hub, '4').send({ type: 'screen.join', code, token: known }), null);
  const thief = guest(hub, '3');
  for (let index = 0; index < 10; index++)
    assert.equal(thief.join(code, 'Eva', { password: `tente${index}` }), 'wrong_password');
  assert.equal(thief.join(code, 'Eva', { password: 'segredo' }), 'too_many_tries');
  hub.closeAll('room_expired');
});

test('a locked room stays locked after an update', () => {
  const old = new Hub();
  const host = guest(old, '1');
  host.create({ access: 'password', password: 'segredo' });
  const { code } = host.room();
  const saved = JSON.parse(JSON.stringify(old.suspend()));
  assert.ok(!JSON.stringify(saved).includes('segredo'));
  const hub = new Hub();
  hub.restore(saved);
  assert.equal(guest(hub, '2').join(code, 'Bia'), 'password_needed');
  assert.equal(guest(hub, '2').join(code, 'Bia', { password: 'segredo' }), null);
  hub.closeAll('room_expired');
});

test('who is kicked from a listed room does not come back', () => {
  const hub = new Hub();
  const host = guest(hub, '1');
  host.create({ access: 'public' });
  const { code } = host.room();
  const eva = guest(hub, '2');
  assert.equal(eva.join(code, 'Eva', { key: keyOf('e') }), null);
  host.send({ type: 'host.kick', playerId: eva.room().you! });
  assert.equal(guest(hub, '3').join(code, 'Outra', { key: keyOf('e') }), 'banned');
  assert.equal(guest(hub, '2').join(code, 'Outra', { key: keyOf('f') }), 'banned');
  assert.equal(guest(hub, '3').join(code, 'Bia', { key: keyOf('b') }), null);
  hub.closeAll('room_expired');
});

test('the same device gets its seat back, and a namesake does not', () => {
  const hub = new Hub();
  const host = guest(hub, '1');
  host.create();
  const { code } = host.room();
  const bia = guest(hub, '2');
  bia.join(code, 'Bia', { key: keyOf('b') });
  const { you } = bia.room();
  hub.disconnect(bia.peer);
  assert.equal(guest(hub, '2').join(code, 'Bia', { key: keyOf('c') }), 'name_taken');
  const back = guest(hub, '2');
  assert.equal(back.join(code, 'Bia', { key: keyOf('b') }), null);
  assert.equal(back.room().you, you);
  assert.match(back.room().players[1]!.tag!, /^.{4}$/);
  hub.closeAll('room_expired');
});

test('limits the listed rooms, in total and per address', () => {
  const hub = new Hub();
  const host = guest(hub, 'x');
  host.create();
  for (let index = 0; index < LIMITS.listedRooms; index++) {
    const ip = `${Math.floor(index / LIMITS.listedRoomsPerIp)}`;
    assert.equal(guest(hub, ip).create({ access: 'public' }), null);
    if (index === LIMITS.listedRoomsPerIp - 1)
      assert.equal(guest(hub, ip).create({ access: 'public' }), 'list_full');
  }
  assert.equal(guest(hub, 'y').create({ access: 'public' }), 'list_full');
  assert.equal(host.send({ type: 'host.access', access: 'public' }), 'list_full');
  // Quem joga entre amigos continua podendo abrir sala.
  assert.equal(guest(hub, 'y').create(), null);
  hub.closeAll('room_expired');
});

test('hides insults and links only in public rooms', () => {
  assert.equal(maskText('vai p0rra www.golpe.com agora'), 'vai ••• ••• agora');
  assert.equal(
    maskText('A Bia computou 3.5 pontos, que disputa!'),
    'A Bia computou 3.5 pontos, que disputa!',
  );
  assert.ok(isRude('N4zista') && !isRude('Mico'));
  const hub = new Hub();
  const host = guest(hub, '1');
  assert.equal(host.create({ access: 'public' }, 'Hitler'), 'rude_name');
  host.create({ access: 'public' });
  host.send({ type: 'chat', text: 'entra em golpe.com' });
  assert.equal(host.last('chat').message.text, 'entra em •••');
  hub.closeAll('room_expired');
});
