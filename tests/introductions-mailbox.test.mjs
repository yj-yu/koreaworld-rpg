import test from 'node:test';
import assert from 'node:assert/strict';
import { capacity, mailbox } from '../public/god/introductions/mailbox.js';
import { postcard, retarget } from '../public/god/introductions/postcards.js';
import { routes } from '../public/god/introductions/encounter.js';
import { requests } from '../public/god/introductions/neighbours.js';

const fast = 'SI1-232G2K22';
const walk = 'SI1-232G2JZZ';
const budget = retarget(walk, 'passes').code;
const first = 'SI1-22222222';

test('receiving a challenge never records a local completion', () => {
  const box = mailbox();
  assert.equal(box.receive('invalid'), 'invalid');
  assert.equal(box.receive(fast), 'received');
  assert.equal(box.receive('  ' + fast.toLowerCase()), 'duplicate');
  assert.equal(box.receive(first), 'received');
  assert.deepEqual(box.sent(), []);
  assert.equal(box.list('unplayed').length, 2);
  assert.equal(box.list('behind').length, 0);
  assert.equal(box.list('cleared').length, 0);
  assert.equal(box.match(fast).comparison, null);
  assert.equal(box.match(walk), null);
  assert.deepEqual(box.list().map(m => m.opponent.code), [first, fast]);
});

test('pinning only affects the selected mission and is removed with the card', () => {
  const box = mailbox();
  assert.equal(box.pin(fast), false);
  box.receive(fast);
  box.receive(first);
  assert.ok(box.pin(fast));
  assert.equal(box.target('solo', 1).code, fast);
  assert.equal(box.target('solo', 0), null);
  assert.equal(box.target('crew', 1), null);
  assert.ok(box.pin(first));
  assert.equal(box.match(fast).pinned, false);
  assert.equal(box.pin('invalid'), false);
  assert.equal(box.target('solo', 0).code, first);
  assert.ok(box.remove(fast));
  assert.equal(box.match(first).pinned, true);
  assert.ok(box.remove(first));
  assert.equal(box.remove(first), false);
  assert.equal(box.target('solo', 0), null);
});

test('personal bests track each objective independently across retries', () => {
  const box = mailbox();
  for (const code of [first, fast, budget, walk]) box.receive(code);
  assert.equal(box.record('broken'), false);
  assert.ok(box.record(walk));
  assert.equal(box.record(walk), false);
  assert.equal(box.match(fast).comparison.result, 'loss');
  assert.deepEqual(box.list('behind').map(m => m.opponent.code), [fast]);
  assert.equal(box.list('cleared').length, 2);
  assert.ok(box.record(fast));
  assert.equal(box.match(fast).comparison.result, 'tie');
  assert.equal(box.match(walk).comparison.result, 'win');
  assert.equal(box.match(budget).comparison.result, 'tie');
  assert.equal(box.match(budget).personal.code, budget);
  assert.equal(box.list('unplayed').length, 1);
  assert.equal(box.list('cleared').length, 3);
  assert.equal(box.sent().length, 3);
  assert.equal(box.record(walk), false);
  assert.ok(box.remove(budget));
  assert.ok(box.sent().some(c => c.code === budget));
});

test('capacity is explicit and a new arrival cannot silently evict a pinned record', () => {
  const box = mailbox();
  const codes = requests.map((r, i) => postcard('solo', i, routes(r)[0].path.map(l => l.key)).code);
  assert.equal(codes.length, capacity);
  for (const code of codes) assert.equal(box.receive(code), 'received');
  box.pin(codes[0]);
  assert.equal(box.receive(budget), 'full');
  assert.equal(box.receive(codes[1]), 'duplicate');
  assert.equal(box.receive('not a code'), 'invalid');
  assert.equal(box.list().length, capacity);
  assert.ok(box.remove(codes[1]));
  assert.equal(box.receive(budget), 'received');
  assert.equal(box.match(codes[0]).pinned, true);
  assert.ok(box.pin(null));
  assert.equal(box.match(codes[0]).pinned, false);
});

test('snapshots never share mutable rows with another mailbox or a later comparison', () => {
  const box = mailbox();
  box.receive(fast);
  box.pin(fast);
  box.record(walk);
  box.sent()[0].rows[0].pop();
  box.match(fast).comparison.rows[0].legs.length = 0;
  box.list()[0].opponent.metrics.time = -1;
  box.target('solo', 1).metrics.passes = -5;
  const match = box.match(fast);
  assert.equal(match.opponent.metrics.passes, 1);
  assert.equal(match.opponent.metrics.time, 32);
  assert.equal(match.personal.rows[0].length, 3);
  assert.equal(match.comparison.rows[0].legs.length, 3);
  assert.equal(mailbox().list().length, 0);
  assert.equal(mailbox().sent().length, 0);
});
