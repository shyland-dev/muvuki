import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cuesBetween, hurryMs, sceneOf } from '../projects/client/src/audio/cues.ts';

const player = (id, more) => ({ id, connected: true, ready: false, vote: null, ...more });
const room = (more) => ({
  phase: 'lobby',
  players: [player('p1'), player('p2')],
  startsInMs: null,
  tournament: null,
  results: null,
  game: null,
  ...more,
});
const playing = (game) => room({ phase: 'playing', game });
const quiz = (more) => ({
  id: 'choice',
  phase: 'answering',
  round: 1,
  remainingMs: 9_000,
  answered: [],
  result: null,
  ...more,
});
const cues = (before, after, expired = false) =>
  cuesBetween(playing(before), playing(after), expired);

test('each scene has its music', () => {
  const tournament = { games: ['quiz', 'bomb', 'word'], index: 2 };
  assert.equal(sceneOf(room()), 'lobby');
  assert.equal(sceneOf(room({ phase: 'guide' })), 'guide');
  assert.equal(sceneOf(playing(quiz())), 'game');
  assert.equal(sceneOf(room({ phase: 'results' })), 'lobby');
  assert.equal(sceneOf(room({ phase: 'results', tournament })), 'party');
  const results = { scores: [{ playerId: 'p1', points: 10 }] };
  const over = { phase: 'results', results };
  assert.deepEqual(cuesBetween(playing(quiz()), room(over), false), ['fanfare']);
  assert.deepEqual(cuesBetween(playing(quiz()), room({ ...over, tournament }), false), [
    'champion',
  ]);
});

test('the lobby announces who joins, leaves, votes and gets ready', () => {
  const with2 = (more) => room({ players: [player('p1'), player('p2', more)] });
  assert.deepEqual(cuesBetween(room({ players: [player('p1')] }), room(), false), ['join']);
  assert.deepEqual(cuesBetween(room(), with2({ connected: false }), false), ['leave']);
  assert.deepEqual(cuesBetween(room(), with2({ vote: 'quiz' }), false), ['vote']);
  assert.deepEqual(cuesBetween(room(), with2({ ready: true }), false), ['ready']);
  assert.deepEqual(cuesBetween(room(), room(), false), []);
});

test('answers do not tell if they are right before the reveal', () => {
  assert.deepEqual(cues(quiz(), quiz({ answered: ['p1'] })), ['answer']);
  const reveal = (points) => quiz({ phase: 'reveal', result: { entries: [{ points }] } });
  assert.deepEqual(cues(quiz(), reveal(100)), ['right']);
  assert.deepEqual(cues(quiz(), reveal(0), true), ['timeUp', 'wrong']);
  assert.deepEqual(cues(reveal(0), quiz({ round: 2 })), ['round']);
});

test('false start, bomb and wrong pair have their own sounds', () => {
  const reflex = (tapped) => ({ id: 'reflex', phase: 'waiting', round: 1, tapped });
  assert.deepEqual(cues(reflex([]), reflex(['p1'])), ['foul']);
  const bomb = (more) => ({ id: 'bomb', phase: 'playing', round: 1, step: 1, last: null, ...more });
  assert.deepEqual(cues(bomb(), bomb({ step: 2, last: { playerId: 'p1', right: false } })), [
    'wrong',
  ]);
  assert.deepEqual(cues(bomb(), bomb({ phase: 'reveal' })), ['boom']);
  const memory = (phase) => ({ id: 'memory', phase, turn: 'p1', cards: [] });
  assert.deepEqual(cues(memory('playing'), memory('showing')), ['wrong']);
});

test('the music never gives away a secret time', () => {
  assert.equal(hurryMs(playing(quiz())), 9_000);
  assert.equal(hurryMs(playing(quiz({ phase: 'reveal' }))), null);
  assert.equal(hurryMs(playing({ id: 'bomb', phase: 'playing', remainingMs: null })), null);
  assert.equal(hurryMs(playing({ id: 'reflex', phase: 'go', remainingMs: 3_000 })), null);
});

test('every puzzle sounds as it advances, and louder news win', () => {
  for (const id of ['queens', 'suns', 'sudoku', 'slide', 'pipes', 'flasks', 'code', 'path']) {
    const puzzle = (count, timeMs = null) => ({
      id,
      phase: 'playing',
      round: 1,
      yourCells: null,
      boards: [{ playerId: 'p1', count, timeMs }],
    });
    assert.deepEqual(cues(puzzle(1), puzzle(2)), ['flip'], id);
    assert.deepEqual(cues(puzzle(2), puzzle(1)), [], id);
    assert.deepEqual(cues(puzzle(2), puzzle(3, 9_000)), ['right'], id);
  }
});
