import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, result, readHand, mostSeen } from '../game.js';

// A hand pointing up from the wrist, with the given fingers raised.
function hand(up, turn = 0) {
  const p = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  [5, 9, 13, 17].forEach((base, f) => {
    const x = (f - 1.5) * 2;
    [8, 11, 13, 15].forEach((y, j) => { p[base + j] = { x, y: up.includes(f) ? y : [8, 10, 8, 6][j], z: 0 }; });
  });
  const c = Math.cos(turn), s = Math.sin(turn);
  return p.map(({ x, y, z }) => ({ x: x * c - y * s, y: x * s + y * c, z }));
}

test('every pairing has the right result', () => {
  const table = MOVES.map(a => MOVES.map(b => result(a, b)));
  assert.deepEqual(table, [['draw', 'lose', 'win'], ['win', 'draw', 'lose'], ['lose', 'win', 'draw']]);
});

test('reads each move at any angle', () => {
  for (const turn of [0, 1, Math.PI / 2, Math.PI]) {
    assert.equal(readHand(hand([], turn)), 'rock');
    assert.equal(readHand(hand([0, 1], turn)), 'scissors');
    assert.equal(readHand(hand([0, 1, 2, 3], turn)), 'paper');
    assert.equal(readHand(hand([0], turn)), null);
    assert.equal(readHand(hand([0, 1, 2], turn)), null);
  }
});

test('one bad frame does not change the move, no hand gives none', () => {
  assert.equal(mostSeen(['rock', null, 'rock', 'paper', 'rock']), 'rock');
  assert.equal(mostSeen([null, null, null, 'rock']), null);
  assert.equal(mostSeen([]), null);
});
