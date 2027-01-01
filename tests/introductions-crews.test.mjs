import test from 'node:test';
import assert from 'node:assert/strict';
import { shows, crew, meet, contacts, people } from '../public/god/introductions/crews.js';
import { assignmentBoard, inspect } from '../public/god/introductions/allocation.js';

test('no stage contact can be reached directly from the bookshop', () => {
  const first = contacts[0].map(c => c.id);
  assert.deepEqual(first, [1, 2, 3]);
  assert.deepEqual(new Set(first.flatMap(i => contacts[i].map(c => c.id))), new Set([4, 5, 6]));
  for (const i of [7, 8, 9]) assert.equal(contacts[i].length, 0);
  assert.equal(people.length, 10);
});

test('an appointment can end at closing or begin on reopening', () => {
  const edge = { metres: 68, kind: 'n', id: 2 };
  const breakTime = [2, 10, 20];
  assert.equal(meet(4, edge, false, breakTime).end, 10);
  assert.equal(meet(5, edge, false, breakTime).start, 20);
  assert.equal(meet(19, edge, false, breakTime).start, 20);
  assert.equal(meet(5, edge, false, [1, 10, 20]).start, 6);
});

for (const show of shows) {
  test(show.en + ' follows real links and has a playable finish', () => {
    const stage = crew(show);
    for (const job of stage.jobs) {
      assert.equal(job.menu.length, 12);
      for (const route of job.menu) {
        assert.equal(route.visits.length, 3);
        let time = job.start, previous = 0, walk = 0;
        for (const stop of route.visits) {
          const edge = contacts[previous].find(c => c.id === stop.id);
          assert.ok(edge);
          assert.ok(stop.arrival > time && stop.start >= stop.arrival && stop.end > stop.start);
          if (stop.ride) assert.equal(stop.metres, Math.max(...route.visits.map(v => v.metres)));
          else walk += edge.metres;
          if (show.closed?.[0] === stop.id) {
            assert.ok(stop.end <= show.closed[1] || stop.start >= show.closed[2]);
          }
          previous = stop.id;
          time = stop.end;
        }
        assert.equal(walk, route.metres);
        assert.equal(previous, job.target);
        assert.equal(time, route.finish);
        assert.equal(route.visits.filter(v => v.ride).length, route.tickets);
      }
    }
    const board = assignmentBoard(stage);
    assert.equal(board.snapshot().ok, false);
    const plans = board.preview();
    assert.ok(plans.length);
    for (const plan of plans) assert.ok(inspect(stage, plan.picks).ok);
    for (const { i, to } of plans[0].changes) assert.ok(board.select(i, to));
    assert.ok(board.snapshot().ok);
    while (board.undo()) assert.equal(board.snapshot().redo, true);
    assert.equal(board.snapshot().ok, false);
    const other = assignmentBoard(stage);
    assert.equal(other.snapshot().redo, false);
  });
}
