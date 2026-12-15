import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, livesFor } from '../src/match.js';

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
    assert.ok(rounds >= 3 * m.startLives && rounds <= 4 * m.startLives - 1); // the winner may have lost some too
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
    assert.ok(f >= 20 && f <= 48);
  }
});

test('the spread stays even across matches that share a history', () => {
  const history = { played: {}, last: null };
  const tasks = [...'abcdefghijklmnop'].map((id) => ({ id }));
  const r = seeded(11);
  for (let game = 0; game < 40; game++) {
    const m = new Match(['a', 'b'], r, history);
    for (let i = Math.floor(r() * 9) + 2; i > 0; i--) m.pickTask(tasks);
  }
  const counts = Object.values(history.played);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
});

test('a task switched back on catches up without a streak', () => {
  const history = { played: {}, last: null };
  const all = [...'abcdef'].map((id) => ({ id }));
  const m = new Match(['a', 'b'], seeded(4), history);
  for (let i = 0; i < 60; i++) m.pickTask(all.slice(1));
  const run = Array.from({ length: 12 }, () => m.pickTask(all).id);
  assert.ok(run.filter((id) => id === 'a').length <= 3);
});

test('the next round starts with someone other than the one just caught', () => {
  for (let seed = 1; seed < 30; seed++) {
    const m = new Match(['a', 'b', 'c', 'd'], seeded(seed));
    while (!m.winner) {
      const caught = m.explode();
      if (!m.winner) {
        assert.notEqual(m.current, caught);
        assert.ok(m.current.lives > 0);
      }
    }
  }
});

test('wherever the round starts, every seat from there is caught about equally often', () => {
  const r = seeded(21), hits = [0, 0, 0, 0];
  for (let round = 0; round < 20000; round++) {
    const m = new Match(['a', 'b', 'c', 'd'], r);
    const start = m.turn;
    let left = m.fuse();
    for (;;) {
      left -= 3 + r() * 8;
      if (left <= 0) break;
      m.pass();
      left -= 1.5;
      if (left <= 0) break;
    }
    hits[(m.turn - start + 4) % 4]++;
  }
  for (const h of hits) assert.ok(Math.abs(h / 20000 - 0.25) < 0.04, String(hits));
});

test('bigger groups get fewer lives, so a match never drags on', () => {
  for (let n = 2; n <= 8; n++) {
    const m = new Match(Array.from({ length: n }, (_, i) => `p${i}`), seeded(n));
    assert.equal(m.startLives, livesFor(n));
    assert.ok(m.players.every((p) => p.lives === livesFor(n)));
    // every explosion costs one life; the winner keeps at least one
    const fewest = (n - 1) * livesFor(n), most = n * livesFor(n) - 1;
    assert.ok(fewest >= 3 && most <= 9, `${n} players: ${fewest}–${most} rounds`);
  }
});

test('a task that just came up stays away for at least half a deck, across matches too', () => {
  const history = { played: {}, recent: [] };
  const tasks = Array.from({ length: 26 }, (_, i) => ({ id: `t${i}` }));
  const r = seeded(17), seen = [];
  for (let game = 0; game < 30; game++) {
    const m = new Match(['a', 'b', 'c', 'd'], r, history);
    for (let i = 10 + Math.floor(r() * 30); i > 0; i--) {
      seen.push(m.pickTask(tasks).id);
      if (r() < 0.5) m.pass();
    }
  }
  for (let i = 0; i < seen.length; i++) {
    const again = seen.indexOf(seen[i], i + 1);
    if (again > 0) assert.ok(again - i > 13, `${seen[i]} came back after ${again - i}`);
  }
  const counts = Object.values(history.played);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
});

test('each player gets jobs they have not had yet in this match', () => {
  const tasks = Array.from({ length: 26 }, (_, i) => ({ id: `t${i}` }));
  const m = new Match(['a', 'b', 'c'], seeded(8));
  const mine = { a: [], b: [], c: [] };
  for (let i = 0; i < 60; i++) {
    mine[m.current.id].push(m.pickTask(tasks).id);
    m.pass();
  }
  // a preference, not a rule: the deck's evenness comes first
  for (const list of Object.values(mine)) assert.ok(new Set(list).size >= list.length - 1, String(list));
});

test('an old saved history with only the last task still works', () => {
  const history = { played: { a: 1, b: 1, c: 0 }, last: 'b' };
  const m = new Match(['a', 'b'], seeded(6), history);
  assert.equal(m.pickTask([...'abc'].map((id) => ({ id }))).id, 'c');
  assert.deepEqual(history.recent, ['c', 'b']);
  assert.ok(!('last' in history));
});
