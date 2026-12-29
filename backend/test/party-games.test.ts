import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameAction, GameId, GameView } from '@muvuki/shared';
import {
  ANIMALS,
  DOTS,
  GAMES,
  MINES,
  escopaWorth,
  dotBoxes,
  dotLines,
  minesAround,
  mixCups,
} from '@muvuki/shared';
import type { Game, GameContext } from '../src/games/game.ts';
import { greedWorth } from '../src/games/greed.ts';
import { bidPoints, followSuit } from '../src/games/bids.ts';
import { escopaPlays, escopaPoints } from '../src/games/escopa.ts';
import { halfTotal } from '../src/games/seven-half.ts';
import { GAME_FACTORIES } from '../src/games/index.ts';
import { SECRET_WORDS } from '../src/games/secret-words.ts';

const start = (
  id: GameId,
  count: number,
  rules: object,
  random = Math.random,
  away: ReadonlySet<string> = new Set(),
) =>
  GAME_FACTORIES[id](
    {
      players: Array.from({ length: count }, (_, index) => `p${index + 1}`),
      language: 'pt',
      isActive: (id) => !away.has(id),
      hasLeft: (id) => away.has(id),
      rules: rules as GameContext['rules'],
      speedBonus: true,
      draw: (bank, count) => bank.slice(0, count),
      house: [],
      teamOf: () => null,
      random,
      hasScreen: () => true,
      toViewers: () => {},
    },
    0,
  );
const viewOf = <Id extends GameId>(game: Game, _id: Id, now = 0) =>
  game.view(null, now) as Extract<GameView, { id: Id }>;
const pointsOf = (game: Game, id: string) =>
  game.scores().find(({ playerId }) => playerId === id)!.points;
const choose = (round: number, option: number): GameAction => ({ type: 'choose', round, option });

test('golf: whoever dropped does not hold the hole', () => {
  const away = new Set<string>();
  const game = start('golf', 2, { rounds: 1, seconds: 30 }, Math.random, away);
  const view = () => viewOf(game, 'golf');
  const putt = (id: string) =>
    game.act(id, { type: 'putt', round: view().step, angle: 0, power: 0 }, 0);
  away.add('p2');
  for (let stroke = 0; stroke < 6; stroke++) {
    putt('p1');
    assert.equal(view().phase, 'rolling', 'only the ones in the room count');
    game.advance(game.deadline);
  }
  assert.equal(view().phase, 'reveal');
});

test('spies: a captain who left gives the post to a teammate', () => {
  const away = new Set<string>();
  const game = start('spies', 6, { rounds: 1, seconds: 60 }, Math.random, away);
  const [captain] = viewOf(game, 'spies').captains;
  away.add(captain);
  game.settle(0);
  const { captains, sides } = viewOf(game, 'spies');
  assert.notEqual(captains[0], captain);
  assert.ok(sides[0].includes(captains[0]));
});

test('draw: with everyone away, the turn waits', () => {
  const away = new Set(['p1', 'p2', 'p3']);
  const game = start('draw', 3, { rounds: 1, seconds: 60 }, Math.random, away);
  game.settle(0);
  assert.equal(viewOf(game, 'draw').round, 1);
});

test('chairs: spots stay secret, early taps start late, and the last one seated wins', () => {
  const game = start('chairs', 4, { rounds: 1, seconds: 6 });
  const view = () => viewOf(game, 'chairs');
  assert.deepEqual(view().chairs, []);
  assert.equal(view().remainingMs, null);
  assert.equal(view().count, 3);
  game.act('p1', choose(view().step, 0), 100);
  assert.deepEqual(view().early, ['p1']);

  let now = game.deadline;
  game.advance(now);
  const [first, second, third] = view().chairs.map(({ spot }) => spot) as [number, number, number];
  game.act('p1', choose(view().step, first), now + 200);
  assert.ok(
    view().chairs.every(({ playerId }) => !playerId),
    'whoever tapped early must wait',
  );
  game.act('p2', choose(view().step, first), now + 300);
  game.act('p3', choose(view().step, first), now + 310);
  assert.equal(view().chairs[0]!.playerId, 'p2', 'the first tap keeps the chair');
  game.act('p3', choose(view().step, second), now + 400);
  game.act('p4', choose(view().step, third), now + 500);
  assert.equal(view().phase, 'showing');
  assert.deepEqual(view().places, [{ playerId: 'p1', place: 4 }]);

  // Ninguém mais senta além de p2: os outros saem empatados.
  now = game.deadline;
  game.advance(now);
  now = game.deadline;
  game.advance(now);
  game.act('p2', choose(view().step, view().chairs[0]!.spot), now + 100);
  game.advance(game.deadline);
  game.advance(game.deadline);
  assert.equal(view().phase, 'reveal');
  assert.deepEqual(
    ['p1', 'p2', 'p3', 'p4'].map((id) => pointsOf(game, id)),
    [0, 100, 67, 67],
  );
  game.advance(game.deadline);
  assert.ok(game.finished);
});

test('chairs: nobody seated ends the round instead of dancing forever', () => {
  const game = start('chairs', 2, { rounds: 1, seconds: 6 });
  for (let step = 0; step < 4 && !game.finished; step++) game.advance(game.deadline);
  assert.ok(game.finished);
  assert.equal(pointsOf(game, 'p1'), 0);
});

test('statue: running on red goes back to the start, and holding still keeps the distance', () => {
  const game = start('statue', 4, { rounds: 1, seconds: 60 }, () => 0.5);
  const runner = (id: string, now = 0) =>
    viewOf(game, 'statue', now).runners.find(({ playerId }) => playerId === id)!;
  game.act('p1', choose(1, 1), 0);
  game.act('p2', choose(1, 1), 0);
  assert.equal(viewOf(game, 'statue').remainingMs, null, 'the turn must be a surprise');
  assert.equal(Math.round(runner('p1', 1_000).progress), 10);
  let now = game.deadline;
  game.advance(now);
  assert.equal(viewOf(game, 'statue').phase, 'turning');
  game.act('p2', choose(1, 0), now);
  now = game.deadline;
  game.advance(now);
  assert.equal(viewOf(game, 'statue').phase, 'red');
  assert.ok(runner('p1').caught);
  assert.equal(runner('p1').progress, 0);
  assert.ok(runner('p2').progress > 30);
  game.act('p2', choose(1, 1), now + 100);
  assert.equal(runner('p2').progress, 0, 'moving on red counts too');

  // Quem chega ganha pela ordem, e a corrida acaba com metade do outro lado.
  for (let step = 0; step < 60 && viewOf(game, 'statue').phase !== 'reveal'; step++) {
    now = game.deadline;
    game.advance(now);
    const { phase } = viewOf(game, 'statue', now);
    if (phase === 'green') for (const id of ['p1', 'p2']) game.act(id, choose(1, 1), now + 1);
    if (phase === 'turning') for (const id of ['p1', 'p2']) game.act(id, choose(1, 0), now + 1);
  }
  assert.equal(viewOf(game, 'statue').phase, 'reveal');
  assert.equal(runner('p1').place, 1);
  assert.equal(pointsOf(game, 'p1'), 100);
  assert.equal(pointsOf(game, 'p3'), 0);
});

test('cups: the ball follows its cup through every swap', () => {
  assert.deepEqual(mixCups(3, [[0, 1], [1, 2]]), [1, 2, 0]); // prettier-ignore
  const game = start('cups', 2, { rounds: 1, seconds: 8 });
  game.advance(game.deadline);
  assert.equal(viewOf(game, 'cups').phase, 'mixing');
  game.advance(game.deadline);
  const { cups, swaps, start: from, ball } = viewOf(game, 'cups');
  assert.equal(ball, null);
  // Segue a bolinha à mão, uma troca por vez.
  let place = from;
  for (const [a, b] of swaps) place = place === a ? b : place === b ? a : place;
  game.act('p1', choose(1, place), game.deadline - 5_000);
  game.act('p2', choose(1, (place + 1) % cups), game.deadline - 4_000);
  assert.equal(viewOf(game, 'cups').ball, place);
  assert.equal(pointsOf(game, 'p1'), 150);
  assert.equal(pointsOf(game, 'p2'), 0);
});

test('slap: the fastest reaction wins, and a wrong slap costs points only to who has them', () => {
  const game = start('slap', 3, { rounds: 2 });
  const view = () => viewOf(game, 'slap');
  const slap = (id: string, reactionMs: number) =>
    game.act(id, { type: 'tap', round: view().step, reactionMs }, 0);
  const toMatch = () => {
    while (view().phase !== 'playing' || view().card.rank !== view().count)
      game.advance(game.deadline);
  };
  assert.notEqual(view().card.rank, view().count);
  slap('p1', 300);
  assert.equal(pointsOf(game, 'p1'), 0);
  toMatch();
  slap('p1', 420);
  slap('p2', 310);
  slap('p3', 310);
  assert.equal(view().phase, 'showing');
  assert.deepEqual(
    view().result!.map(({ playerId, points }) => [playerId, points]),
    [['p2', 30], ['p3', 30], ['p1', 10]], // prettier-ignore
  );
  game.advance(game.deadline);
  assert.equal(view().phase, 'playing');
  slap('p2', 300);
  assert.equal(pointsOf(game, 'p2'), 20);
  toMatch();
  game.advance(game.deadline);
  assert.deepEqual(view().result, []);
  game.advance(game.deadline);
  assert.equal(view().phase, 'reveal');
  game.advance(game.deadline);
  assert.ok(game.finished);
});

const near = (cells: readonly number[], cell: number) =>
  minesAround(cell).filter((other) => cells[other]! >= MINES.found).length;

test('mines: finding one plays again, numbers are right, and every mine ends the match', () => {
  const game = start('mines', 3, { seconds: 20 });
  const view = () => viewOf(game, 'mines');
  assert.deepEqual(minesAround(0), [1, 10, 11]);
  assert.equal(minesAround(55).length, 8);
  for (let moves = 0; moves < 100 && view().phase === 'playing'; moves++) {
    const { turn, step, left } = view();
    const cell = view().cells.indexOf(MINES.hidden);
    const other = view().players.find((id) => id !== turn)!;
    game.act(other, choose(step, cell), 0);
    assert.equal(view().step, step, 'only who has the turn plays');
    game.act(turn!, choose(step, cell), 0);
    if (view().phase === 'playing')
      assert.equal(view().turn === turn, view().left < left, 'a mine keeps the turn');
  }
  const { cells, left, totals } = view();
  assert.equal(left, 0);
  assert.equal(totals.reduce((sum, { count }) => sum + count, 0), MINES.count); // prettier-ignore
  cells.forEach((value, cell) => {
    if (value >= 0 && value < MINES.found) assert.equal(value, near(cells, cell));
  });
});

test('dots: closing a box keeps the turn, and the last line ends the match', () => {
  assert.deepEqual(dotLines(0), [0, 5, 30, 31]);
  assert.deepEqual(dotBoxes(5), [0, 5]);
  assert.deepEqual(dotBoxes(30), [0]);
  for (let line = 0; line < DOTS.lines; line++)
    for (const box of dotBoxes(line)) assert.ok(dotLines(box).includes(line));
  const game = start('dots', 2, { seconds: 20 });
  const view = () => viewOf(game, 'dots');
  const draw = (line: number) => {
    const { turn, step } = view();
    game.act(turn!, choose(step, line), 0);
    return turn;
  };
  for (const line of [0, 5, 30]) assert.notEqual(draw(line), view().turn);
  const closer = draw(31);
  assert.equal(view().turn, closer);
  assert.equal(pointsOf(game, closer!), 10);
  for (let line = 0; line < DOTS.lines; line++) if (view().lines[line] === null) draw(line);
  assert.equal(view().phase, 'reveal');
  assert.ok(!view().boxes.includes(null));
});

test('boards: a room that stopped playing does not hold the match forever', () => {
  for (const id of ['mines', 'dots'] as const) {
    const game = start(id, 3, { seconds: 20 });
    for (let turn = 0; turn < 8 && !game.finished; turn++) game.advance(game.deadline);
    assert.ok(game.finished, id);
  }
});

test('snakes: no way back, walls and bodies end it, and the last one takes the round', () => {
  const game = start('snakes', 2, { rounds: 1 });
  const view = () => viewOf(game, 'snakes');
  const heading = () => view().snakes.find(({ playerId }) => playerId === 'p1')!.heading;
  const first = heading();
  game.act('p1', choose(1, (first + 2) % 4), 0);
  game.advance(game.deadline);
  assert.equal(heading(), first, 'a snake cannot turn around');
  game.act('p1', choose(1, 0), 0);
  game.advance(game.deadline);
  assert.equal(heading(), 0);
  // p1 sobe até a parede antes de p2 chegar à dele.
  for (let step = 0; step < 40 && view().phase !== 'reveal'; step++) game.advance(game.deadline);
  assert.equal(pointsOf(game, 'p2'), 100);
  assert.equal(pointsOf(game, 'p1'), 0);
  for (const count of [2, 5, 12]) {
    const full = viewOf(start('snakes', count, { rounds: 1 }), 'snakes');
    assert.equal(new Set(full.snakes.map(({ path }) => path.at(-1))).size, count);
  }
});

test('greed: dice are worth what the guide says, and a bad roll takes the round', () => {
  const worth = (...dice: number[]) => greedWorth(dice).points;
  assert.equal(worth(1, 5, 3), 150);
  assert.equal(worth(1, 1, 1), 1_000);
  assert.equal(worth(4, 4, 4, 2), 400);
  assert.equal(worth(5, 5, 5, 5, 1), 1_100);
  assert.equal(worth(1, 2, 3, 4, 5, 6), 1_500);
  assert.equal(worth(2, 3, 4, 6), 0);
  assert.deepEqual(greedWorth([2, 5, 2, 2]).kept, [true, true, true, true]);

  for (let match = 0; match < 30; match++) {
    const game = start('greed', 2, { rounds: 1, seconds: 30 });
    const seat = (id: string) =>
      viewOf(game, 'greed').seats.find(({ playerId }) => playerId === id)!;
    while (seat('p1').state === 'rolling') game.act('p1', choose(seat('p1').step, 1), 0);
    assert.equal(seat('p1').pot, 0);
    const { pot, state, step } = seat('p2');
    if (state === 'rolling') game.act('p2', choose(step, 0), 0);
    assert.equal(viewOf(game, 'greed').phase, 'reveal');
    assert.equal(seat('p2').total, pot);
    assert.equal(pointsOf(game, 'p2'), pot ? pot / 10 + 50 : 0);
  }
});

test('letters: each letter counts once, the table can refuse a word, and time takes people out', () => {
  const game = start('letters', 3, { rounds: 1, seconds: 15 });
  const view = () => viewOf(game, 'letters');
  const say = (word: string) => game.act(view().turn!, { type: 'word', word }, 0);
  const [first, second, third] = view().alive as [string, string, string];
  say('123');
  say('B');
  assert.equal(view().turn, first);
  say('  Ábaco  ');
  assert.equal(view().turn, second);
  assert.deepEqual(view().last, { playerId: first, word: 'Ábaco', letter: 'A' });
  say('Anta');
  assert.equal(view().turn, second, 'a burned letter does not count');

  game.act(first, choose(view().step, 0), 0);
  assert.deepEqual(view().vetoes, [], 'nobody refuses their own word');
  game.act(second, choose(view().step, 0), 0);
  assert.equal(view().needed, 2);
  game.act(third, choose(view().step, 0), 0);
  assert.equal(view().turn, first, 'the author tries again');
  assert.ok(view().letters.every(({ used }) => !used));

  say('Bola');
  game.advance(game.deadline);
  assert.deepEqual(view().places, [{ playerId: second, place: 3 }]);
  game.advance(game.deadline);
  assert.equal(view().phase, 'reveal');
  assert.deepEqual(
    [first, second, third].map((id) => pointsOf(game, id)),
    [100, 0, 50],
  );
});

const card = (rank: number, suit: number) => ({ rank, suit });

/** Joga até o fim só com os robôs, sem repetir jogada recusada para sempre. */
function playOut(game: Game, count: number, check: () => void) {
  let now = 0;
  for (let step = 0; step < 5_000 && !game.finished; step++) {
    let hasMoved = false;
    for (let index = 1; index <= count; index++) {
      const move = game.robotMove(`p${index}`, 0.7);
      if (!move) continue;
      game.act(`p${index}`, move.action(), ++now);
      hasMoved = true;
    }
    if (!hasMoved) {
      now = game.deadline;
      game.advance(now);
    }
    check();
  }
  assert.ok(game.finished);
}

test('bids: calls stay secret until everyone has one, and exact calls pay more', () => {
  assert.equal(bidPoints(2, 2), 120);
  assert.equal(bidPoints(0, 0), 100);
  assert.equal(bidPoints(2, 1), 30);
  assert.equal(bidPoints(0, 3), 0);
  assert.deepEqual(followSuit([card(3, 0), card(9, 1)], 1), [1]);
  assert.deepEqual(followSuit([card(3, 0), card(9, 1)], 2), [0, 1]);

  const game = start('bids', 3, { rounds: 2, seconds: 15 });
  const view = () => viewOf(game, 'bids');
  game.act('p1', choose(view().step, 3), 1);
  assert.deepEqual(view().bids, [], 'more tricks than cards');
  game.act('p1', choose(view().step, 2), 1);
  assert.deepEqual(view().bids, [{ playerId: 'p1', bid: null }]);
  assert.equal((game.view('p1', 0) as ReturnType<typeof view>).bids[0]!.bid, 2);
  game.act('p1', choose(view().step, 0), 1);
  for (const id of ['p2', 'p3']) game.act(id, choose(view().step, 1), 2);
  assert.equal(view().phase, 'playing');
  assert.deepEqual(
    view().bids.map(({ bid }) => bid),
    [2, 1, 1],
  );
  for (const count of [2, 5, 12])
    playOut(start('bids', count, { rounds: 4, seconds: 15 }), count, () => {});
});

test('bids: every trick is counted and hands stay secret', () => {
  const game = start('bids', 4, { rounds: 3, seconds: 15 });
  playOut(game, 4, () => {
    const view = viewOf(game, 'bids');
    assert.deepEqual(view.yourHand, []);
    if (view.phase === 'reveal')
      assert.equal(
        view.seats.reduce((sum, { score }) => sum + score!, 0),
        view.round + 1,
      );
  });
});

test('sevenhalf: the first card is secret, busting shows it and the closest wins', () => {
  assert.equal(halfTotal([card(7, 0), card(12, 1)]), 7.5);
  assert.equal(halfTotal([card(14, 0), card(3, 1), card(11, 1)]), 4.5);
  const game = start('sevenhalf', 3, { rounds: 1, seconds: 25 });
  const hands = () => viewOf(game, 'sevenhalf').hands;
  assert.ok(hands().every(({ cards, total }) => cards[0] === null && total === null));
  while (hands()[0]!.status !== 'bust' && hands()[0]!.status !== 'stand')
    game.act('p1', { type: 'hit' }, 1);
  assert.equal(hands()[0]!.total === null, hands()[0]!.status === 'stand');
  game.act('p2', { type: 'stand' }, 2);
  assert.equal(viewOf(game, 'sevenhalf').phase, 'playing');
  game.act('p3', { type: 'stand' }, 3);
  assert.equal(viewOf(game, 'sevenhalf').phase, 'reveal');
  for (const { total, points } of hands()) {
    assert.ok(total !== null);
    if (total > 7.5) assert.equal(points, 0);
    else assert.ok(points! >= 40);
  }
  playOut(start('sevenhalf', 12, { rounds: 3, seconds: 25 }), 12, () => {});
});

test('trumps: only the caller picks, cards open together and the biggest number wins', () => {
  assert.equal(ANIMALS.length, 40);
  const game = start('trumps', 3, { rounds: 1, seconds: 20 });
  const view = () => viewOf(game, 'trumps');
  const caller = view().callerId;
  const other = view().players.find((id) => id !== caller)!;
  game.act(other, choose(view().step, 0), 1);
  assert.equal(view().phase, 'calling');
  game.act(caller, choose(view().step, 4), 1);
  assert.equal(view().phase, 'calling');
  game.act(caller, choose(view().step, 1), 1);
  assert.equal(view().stat, 1);
  game.act(other, choose(view().step, 0), 2);
  assert.ok(view().seats.every(({ animal }) => animal === null));
  assert.deepEqual(view().yourHand, []);
  for (const id of view().players) game.act(id, choose(view().step, 0), 3);
  assert.equal(view().phase, 'showing');
  const speeds = view().seats.map(({ animal }) => ANIMALS[animal!]![1]);
  for (const [index, seat] of view().seats.entries())
    assert.equal(seat.isBest, speeds[index] === Math.max(...speeds));
  for (const count of [2, 7, 12])
    playOut(start('trumps', count, { rounds: 2, seconds: 20 }), count, () => {});
});

test('escopa: takes add up to 15, sweeps count and all 40 cards end up with someone', () => {
  assert.deepEqual([14, 2, 7, 11, 12, 13].map((rank) => escopaWorth(card(rank, 0))), [
    1, 2, 7, 8, 9, 10,
  ]); // prettier-ignore
  const table = [card(5, 0), card(3, 1), card(11, 2)];
  assert.deepEqual(escopaPlays([card(7, 3), card(2, 0)], table), [
    { card: 0, takes: [0, 1] },
    { card: 0, takes: [2] },
    { card: 1, takes: [0, 2] },
  ]);
  assert.deepEqual(escopaPlays([card(14, 0)], [card(2, 0)]), [{ card: 0, takes: [] }]);
  assert.deepEqual(escopaPoints([[card(7, 3), card(2, 0)], [card(3, 3)]], [1, 0]), [4, 0]);
  for (const count of [2, 5, 12]) {
    const game = start('escopa', count, { rounds: 1, seconds: 20 });
    playOut(game, count, () => {
      const view = viewOf(game, 'escopa');
      assert.deepEqual(view.yourHand, []);
      assert.deepEqual(view.yourPlays, []);
      assert.doesNotMatch(JSON.stringify(view), /hands|stock|piles|lastTaker/);
      for (const { result, taken, table: left } of view.boards)
        if (result !== null) assert.equal(taken[0] + taken[1] + left.length, 40);
    });
  }
});

test('every game leaves the reveal before its time is up', () => {
  for (const { id, minPlayers } of GAMES) {
    if (id === 'house') continue;
    const game = start(id, Math.max(4, minPlayers), {
      rounds: 2,
      seconds: 10,
      discussion: 10,
    });
    let now = 0;
    for (let step = 0; !game.finished && game.view(null, now).phase !== 'reveal'; step++) {
      assert.ok(step < 5_000, `${id} must reach a reveal`);
      now = Math.max(now, game.deadline);
      game.advance(now);
    }
    // Sem ninguém escrever, estes não têm o que mostrar e acabam direto.
    if (game.finished && (id === 'telephone' || id === 'friends')) continue;
    const shown = JSON.stringify(game.view(null, now));
    assert.ok(game.deadline > now, id);
    game.advance(now);
    assert.ok(game.finished || JSON.stringify(game.view(null, now)) !== shown, `${id} must go on`);
  }
});

test('word: a double tap spends only one try', () => {
  const game = start('word', 2, { rounds: 1, seconds: 60 });
  const tries = () => viewOf(game, 'word').boards.find(({ playerId }) => playerId === 'p1')!.marks;
  const words = SECRET_WORDS.pt.filter((word) => word !== SECRET_WORDS.pt[0]);
  for (const word of [words[0]!, words[0]!]) game.act('p1', { type: 'word', word }, 0);
  assert.equal(tries().length, 1);
  game.act('p1', { type: 'word', word: words[1]! }, 0);
  assert.equal(tries().length, 2);
});

test('defuse: the same wrong button costs only once in each step', () => {
  const game = start('defuse', 3, { rounds: 1, seconds: 90 });
  const { step, operatorId } = viewOf(game, 'defuse');
  // Botões que nenhuma etapa tem são sempre errados.
  for (const option of [98, 98, 99]) game.act(operatorId, choose(step, option), 0);
  assert.equal(viewOf(game, 'defuse').mistakes, 2);
});

test('truth: changing only the bet counts and keeps the place in the queue', () => {
  const game = start('truth', 2, { rounds: 1, seconds: 20 });
  const answer = (id: string, bet: number, now: number) =>
    game.act(id, { type: 'choose', round: 1, option: 0, bet }, now);
  const entryOf = (id: string) => {
    const view = game.view(null, 0);
    assert.ok(view.id === 'choice');
    return view.result!.entries.find(({ playerId }) => playerId === id)!;
  };
  answer('p1', 0, 1_000);
  answer('p1', 2, 5_000);
  answer('p2', 0, 6_000);
  assert.equal(entryOf('p1').timeMs, 1_000);
  assert.notEqual(entryOf('p1').points, entryOf('p2').points);
});
