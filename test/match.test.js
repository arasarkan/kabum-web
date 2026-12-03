import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/match.js';

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

test('the bomb skips players who are out and the last one standing wins', () => {
  for (let seed = 1; seed < 40; seed++) {
    const r = seeded(seed), m = new Match(['a', 'b', 'c', 'd'], r);
    let rounds = 0;
    while (!m.winner) {
      for (let i = Math.floor(r() * 9); i > 0; i--) {
        const next = m.nextPlayer;
        m.pass();
        assert.equal(m.current, next);
        assert.ok(m.current.lives > 0);
      }
      m.explode();
      rounds++;
      if (!m.winner) assert.ok(m.current.lives > 0);
    }
    assert.ok(rounds >= 9 && rounds <= 11);
    assert.ok(m.winner.lives > 0);
  }
});

test('two players always pass to each other', () => {
  const m = new Match(['a', 'b'], seeded(2));
  const first = m.current;
  m.pass();
  assert.notEqual(m.current, first);
  m.pass();
  assert.equal(m.current, first);
});

test('every task comes up once before any comes back', () => {
  const m = new Match(['a', 'b'], seeded(9));
  const tasks = [...'abcdefghij'].map((id) => ({ id }));
  for (let deal = 0; deal < 30; deal++) {
    const seen = new Set();
    for (let i = 0; i < tasks.length; i++) seen.add(m.pickTask(tasks).id);
    assert.equal(seen.size, tasks.length);
  }
});

test('a task that is switched off is never dealt', () => {
  const m = new Match(['a', 'b'], seeded(3));
  const all = [...'abcdef'].map((id) => ({ id }));
  m.pickTask(all);
  const some = all.slice(0, 3);
  for (let i = 0; i < 50; i++) assert.ok(some.includes(m.pickTask(some)));
});

test('tasks do not repeat back to back and fuses stay in range', () => {
  const m = new Match(['a', 'b', 'c'], seeded(5));
  const tasks = ['x', 'y', 'z'].map((id) => ({ id }));
  let last = null;
  for (let i = 0; i < 200; i++) {
    const t = m.pickTask(tasks);
    assert.notEqual(t.id, last);
    last = t.id;
    const f = m.fuse();
    assert.ok(f >= 25 && f <= 43);
  }
});
