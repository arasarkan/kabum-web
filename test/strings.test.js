import test from 'node:test';
import assert from 'node:assert/strict';
import { languages } from '../src/strings.js';

const shape = (v) => (Array.isArray(v) ? 'list' : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);

test('both languages have the same texts', () => {
  assert.deepEqual(shape(languages.en), shape(languages.tr));
  assert.equal(languages.en.wires.length, languages.tr.wires.length);
});

test('headings avoid the one letter the display font lacks', () => {
  const { title, tasks, characters, wires, lists, boom, acts, twisters, stop, left, right } = languages.tr;
  for (const s of [...title, boom, stop, left, right, ...wires, ...lists, ...acts, ...twisters, ...Object.values(tasks).map((x) => x[0]), ...Object.values(characters).flat()]) {
    assert.ok(!s.includes('İ'), s);
  }
});
