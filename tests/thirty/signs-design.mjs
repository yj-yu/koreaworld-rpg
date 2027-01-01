import test from 'node:test';
import assert from 'node:assert/strict';
import { template, loadDesign, customHall, verify } from '../../public/journey/thirty/signs/design.js';
import { boardSession, wayfinding } from '../../public/journey/thirty/signs/journal.js';
import { hall, hallCount } from '../../public/journey/thirty/signs/halls.js';
import { solve } from '../../public/journey/thirty/signs/simulation.js';

test('each template exports numeric design data with a stable hall topology', () => {
  for (let i = 0; i < hallCount; i++) {
    const data = template(i);
    const code = JSON.stringify(data);
    assert.ok(code.length <= 2048);
    assert.deepEqual(loadDesign(code), { data });
    const board = customHall(data);
    assert.deepEqual(board.nodes, hall(i).nodes);
    assert.deepEqual(board.forks, hall(i).forks);
    assert.deepEqual(board.riders, hall(i).riders);
    assert.deepEqual(board.capacity, hall(i).capacity);
    assert.deepEqual(board.edges.map(e => [e.from, e.to]), hall(i).edges.map(e => [e.from, e.to]));
    for (const hold of [true, false]) {
      const result = verify(board, hold);
      assert.ok(result.minimum <= result.used);
      assert.ok(result.used <= board.budget);
      assert.equal(solve(board, [], hold).seconds, result.seconds);
      assert.equal(solve({ ...board, budget: result.minimum - 1 }, [], hold), null);
    }
  }
});

test('opening a gate restores the 30-second hold without altering ordinary play', () => {
  const data = template(0);
  data.edges[0][1] = 10;
  const closed = customHall(data);
  assert.equal(verify(closed, false).seconds, 100);
  assert.deepEqual(verify(closed, true), { error: 'gate', index: 0 });
  data.edges[0][1] = -1;
  assert.equal(verify(customHall(data), true).seconds, 156);
  assert.equal(closed.edges[0].closes, 10);
  assert.equal(hall(0).edges[0].closes, undefined);
});

test('verification finds the affected rider and distinguishes stairs from timing', () => {
  const data = template(1);
  data.flows[1][3] = 1;
  data.edges[1][2] = 1;
  assert.deepEqual(verify(customHall(data), true), { error: 'stairs', index: 1 });
  data.edges[1][2] = 0;
  data.flows[1][2] = 55;
  assert.deepEqual(verify(customHall(data), true), { error: 'late', index: 1 });
});

test('a shortage of stock is different from a conflict over wall slots', () => {
  const data = template(7);
  data.budget = 7;
  assert.deepEqual(verify(customHall(data), true), { error: 'budget', minimum: 8 });
  data.budget = 8;
  data.slots.fill(1);
  assert.deepEqual(verify(customHall(data), false), { error: 'slots' });
});

test('redirecting an entrance changes the minimum supply independently from fastest arrival', () => {
  const data = template(7);
  data.flows[0][0] = 4;
  const board = customHall(data);
  assert.equal(board.goals.length, 2);
  const result = verify(board, true);
  assert.deepEqual(result, { minimum: 5, used: 6, seconds: 105 });
  data.budget = 5;
  const slow = verify(customHall(data), true);
  assert.equal(slow.minimum, 5);
  assert.ok(slow.seconds > result.seconds);
});

test('a playtest uses an isolated board, and a campaign draft remains identical', () => {
  const writes = [];
  const campaign = wayfinding(2, false, null, data => writes.push(data));
  campaign.place(campaign.hint());
  const before = structuredClone(campaign.report);
  const data = template(5);
  data.edges[0][0] = 9;
  const board = customHall(data);
  const practice = boardSession(board, true, null, () => {});
  for (let i = 0; !practice.result && i < 12; i++) practice.place(practice.hint());
  assert.equal(practice.result.seconds, verify(board, true).seconds);
  assert.equal(writes.length, 1);
  assert.deepEqual(campaign.report, before);
  assert.equal(campaign.signs.length, 1);
});

test('code import rejects out-of-range data and never accepts a custom graph or executable content', () => {
  for (const input of ['', 'null', '[]', 'a'.repeat(2049), '{']) assert.equal(loadDesign(input).error, 'format');
  for (const mutate of [
    d => { d.v = 2; }, d => { d.level = 88; }, d => { d.budget = 0; },
    d => { d.flows[0][0] = 99; }, d => { d.flows[0][1] = -1; },
    d => { d.flows[0][2] = 601; }, d => { d.flows[0][3] = true; },
    d => { d.slots[0] = 4; }, d => { d.slots.pop(); },
    d => { d.edges[0] = null; }, d => { d.edges[0][1] = -2; },
    d => { d.edges[0][0] = 0.25; }, d => { d.edges[0][2] = 2; },
    d => { d.edges.push([99, 1, 1]); }, d => { d.body = '<div>hello</div>'; }
  ]) {
    const data = template(0);
    mutate(data);
    assert.ok(loadDesign(JSON.stringify(data)).error);
  }
});
