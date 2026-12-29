import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pourFlask, slideTile, wetPipes, type GameId, type GameView } from '@muvuki/shared';
import { CodeGame, codesLeft, markCode } from '../src/games/code.ts';
import { createFlasks, solveFlasks } from '../src/games/flasks.ts';
import type { Game, GameContext } from '../src/games/game.ts';
import { GAME_FACTORIES } from '../src/games/index.ts';
import { createPipes, isPipesSolved, solvePipes } from '../src/games/pipes.ts';
import { createSlide } from '../src/games/slide.ts';
import { createSudoku, isSudokuSolved, solveSudoku } from '../src/games/sudoku.ts';

const contextOf = (count: number): GameContext => ({
  players: Array.from({ length: count }, (_, index) => `p${index + 1}`),
  language: 'pt',
  isActive: () => true,
  hasLeft: () => false,
  rules: { rounds: 1, seconds: 60 } as GameContext['rules'],
  speedBonus: true,
  draw: () => [],
  house: [],
  teamOf: () => null,
  random: Math.random,
  hasScreen: () => true,
  toViewers: () => {},
});

const viewOf = <Id extends GameId>(game: Game, _id: Id, viewer: string | null = null) =>
  game.view(viewer, 0) as Extract<GameView, { id: Id }>;

test('sudoku: one solution only, few numbers given and quick to create', () => {
  const started = performance.now();
  for (const count of [18, 14, 11])
    for (let index = 0; index < 20; index++) {
      const puzzle = createSudoku(count, Math.random);
      assert.deepEqual(solveSudoku(puzzle.given), [puzzle.solution]);
      assert.ok(isSudokuSolved(puzzle.solution, puzzle));
      assert.ok(!isSudokuSolved(puzzle.given, puzzle));
      assert.ok(puzzle.given.filter(Boolean).length <= count + 3);
    }
  assert.ok((performance.now() - started) / 60 < 30, 'a board must not hold the server');
});

test('slide: a tap pushes the whole line, and only the line of the hole', () => {
  const tiles = [1, 2, 3, 4, 5, 6, 0, 7, 8];
  assert.deepEqual(slideTile(3, tiles, 8), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.deepEqual(slideTile(3, tiles, 0), [0, 2, 3, 1, 5, 6, 4, 7, 8]);
  assert.equal(slideTile(3, tiles, 4), tiles);
  assert.equal(slideTile(3, tiles, 6), tiles);
  for (const size of [3, 4] as const) {
    const { given, solution } = createSlide(size, Math.random);
    assert.notDeepEqual(given, solution);
    assert.deepEqual([...given].sort(), [...solution].sort());
  }
});

test('pipes: water reaches every pipe, and a board never comes solved', () => {
  for (const size of [5, 6, 7])
    for (let index = 0; index < 50; index++) {
      const { pipes, solution } = createPipes(size, Math.random);
      assert.ok(!isPipesSolved(size, pipes));
      const turns = solvePipes(size, pipes)!;
      assert.ok(turns);
      assert.equal(solution.length, size * size);
      const game = GAME_FACTORIES.pipes({ ...contextOf(1), rules: { rounds: 1, seconds: 60 } as never }, 0); // prettier-ignore
      assert.equal(viewOf(game, 'pipes').solution, null);
    }
  // Um cano que aponta para fora vaza, mesmo com água em todos.
  assert.equal(wetPipes(1, [1]).length, 1);
  assert.ok(!isPipesSolved(1, [1]));
});

test('code: marks count repeated symbols once', () => {
  const mark = (secret: number[], values: number[]) => {
    const { exact, near } = markCode(secret, values);
    return [exact, near];
  };
  assert.deepEqual(mark([0, 1, 2, 3], [0, 1, 2, 3]), [4, 0]);
  assert.deepEqual(mark([0, 0, 1, 2], [0, 3, 0, 0]), [1, 1]);
  assert.deepEqual(mark([1, 1, 1, 1], [1, 2, 2, 2]), [1, 0]);
  assert.deepEqual(mark([0, 1, 2, 3], [3, 2, 1, 0]), [0, 4]);
  assert.equal(codesLeft([markCode([0, 1, 2, 3], [0, 1, 2, 3])]).length, 1);
});

test('code: eight tries, hidden from the others, and the round ends when all are done', () => {
  const game = new CodeGame(contextOf(2), 0);
  const secret = codesLeft([]).find((values) => {
    const probe = new CodeGame({ ...contextOf(1), random: () => 0 }, 0);
    probe.act('p1', { type: 'cells', round: 1, values }, 0);
    return viewOf(probe, 'code').solution;
  })!;
  assert.deepEqual(secret, [0, 0, 0, 0]);
  const wrong = [0, 1, 2, 3];
  const answer = () => viewOf(game, 'code').solution;
  for (let index = 0; index < 8 && !answer(); index++) {
    game.act('p1', { type: 'cells', round: 1, values: [index % 6, 5, 4, 4] }, 1_000);
    game.act('p2', { type: 'cells', round: 1, values: [index % 6, 5, 5, 4] }, 1_000);
  }
  assert.ok(answer(), 'out of tries ends the round');
  assert.deepEqual(viewOf(game, 'code', null).yourTries, []);
  assert.ok(viewOf(game, 'code', 'p1').yourTries.length <= 8);
  game.act('p1', { type: 'cells', round: 1, values: wrong }, 2_000);
  assert.ok(viewOf(game, 'code', 'p1').yourTries.length <= 8);
});

test('code: a double tap spends only one try', () => {
  const game = new CodeGame({ ...contextOf(2), random: () => 0 }, 0);
  const tries = () => viewOf(game, 'code', 'p1').yourTries.length;
  const send = (values: number[]) => game.act('p1', { type: 'cells', round: 1, values }, 0);
  send([1, 2, 3, 4]);
  send([1, 2, 3, 4]);
  assert.equal(tries(), 1);
  send([1, 2, 3, 5]);
  assert.equal(tries(), 2);
});

test('live previews: the board of the others only shows when it gives nothing away', () => {
  const previewOf = (id: 'queens' | 'path' | 'sudoku' | 'suns' | 'pipes' | 'slide' | 'flasks') => {
    const game = GAME_FACTORIES[id](contextOf(2), 0);
    const values = game.robotMove('p1', 0)!.action();
    assert.ok(values.type === 'cells');
    game.act('p1', values, 0);
    return { board: viewOf(game, id).boards[0]!, values: values.values, game };
  };
  for (const id of ['queens', 'path'] as const) {
    const { board } = previewOf(id);
    assert.deepEqual([board.cells, board.filled], [null, null]);
    assert.ok(board.count > 0);
  }
  for (const id of ['sudoku', 'suns', 'pipes'] as const) {
    const { board } = previewOf(id);
    assert.equal(board.cells, null);
    assert.ok(board.filled!.every((value) => value === 0 || value === 1));
  }
  for (const id of ['slide', 'flasks'] as const) {
    const { board, values } = previewOf(id);
    assert.deepEqual(board.cells, values);
  }
  // No fim da rodada, todos veem o tabuleiro de todos.
  const { game, values } = previewOf('queens');
  game.advance(1);
  assert.deepEqual(viewOf(game, 'queens').boards[0]!.cells, values);
});

test('flasks: the whole top color pours, only onto the same color or an empty flask', () => {
  const cells = [1, 2, 2, 2, 3, 2, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0];
  assert.deepEqual(
    pourFlask(cells, 0, 1),
    [1, 2, 0, 0, 3, 2, 2, 2, 3, 0, 0, 0, 0, 0, 0, 0],
    'what does not fit stays behind',
  );
  assert.deepEqual(pourFlask(cells, 0, 3).slice(12), [2, 2, 2, 0]);
  assert.equal(pourFlask(cells, 0, 2), cells, 'another color');
  assert.equal(pourFlask(cells, 1, 0), cells, 'full');
  assert.equal(pourFlask(cells, 3, 0), cells, 'nothing to pour');
  assert.equal(pourFlask([1, 1, 1, 1, 0, 0, 0, 0], 0, 1).join(''), '11110000', 'already sorted');
});

test('flasks: every board has a solution, never comes sorted and is quick to create', () => {
  const started = performance.now();
  for (const colors of [4, 5, 6])
    for (let index = 0; index < 60; index++) {
      const { given, solution } = createFlasks(colors, Math.random);
      assert.equal(given.length, (colors + 2) * 4);
      assert.deepEqual(solveFlasks(given), solution);
      assert.deepEqual([...solution].sort(), [...given].sort());
      assert.notDeepEqual(given, solution);
    }
  assert.ok((performance.now() - started) / 180 < 30, 'a board must not hold the server');
  // Uma cor por cima da outra nos dois lados, sem frasco vazio: não há o que fazer.
  assert.equal(solveFlasks([1, 2, 1, 2, 2, 1, 2, 1]), null);
});

test('flasks: floating or made-up liquids are refused', () => {
  const game = GAME_FACTORIES.flasks(contextOf(1), 0);
  const { given } = viewOf(game, 'flasks');
  const solved = [...given].sort().reverse();
  const send = (values: readonly number[]) =>
    game.act('p1', { type: 'cells', round: 1, values }, 1_000);
  send([0, ...given.slice(0, -1)]);
  send(solved.map((color) => color && 1));
  assert.deepEqual(viewOf(game, 'flasks', 'p1').yourCells, []);
  send(solved);
  assert.equal(viewOf(game, 'flasks').phase, 'reveal');
});

for (const id of ['sudoku', 'slide', 'pipes', 'flasks', 'code'] as const)
  test(`${id}: robots play it to the end`, () => {
    const game = GAME_FACTORIES[id](contextOf(4), 0);
    let now = 0;
    for (let step = 0; !game.finished && step < 200; step++) {
      for (const player of ['p1', 'p2', 'p3', 'p4']) {
        const move = game.robotMove(player, 0.9);
        if (move) game.act(player, move.action(), (now += 1_000));
      }
      if (viewOf(game, id).phase === 'reveal') game.advance(now);
    }
    if (!game.finished) {
      game.advance(now);
      game.advance(now);
    }
    assert.ok(game.finished);
    assert.ok(game.scores()[0]!.points >= 100, 'someone solves it');
  });
