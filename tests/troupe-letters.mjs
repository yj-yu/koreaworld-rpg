import assert from 'node:assert/strict';
import { chapter, commissions, itinerary, readLetter } from '../public/journey/troupe/dispatch.js';
import { departure, advance, preview, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { routes, follow } from '../public/journey/troupe/connections.js';
import { days, lookup } from '../public/journey/troupe/venues.js';

const ids = new Set();
let count = 0;
const ops = { routes, follow, advance };
for (const story of commissions) {
  assert.ok(!ids.has(story.id));
  ids.add(story.id);
  assert.equal(new Set(story.stops).size, 3);
  for (const stop of story.stops) assert.ok(lookup.has(stop));
  const endings = new Set();
  for (const month of [1, 4, 7, 10]) {
    const start = departure(story.stops[0], month);
    assert.equal(advance(start, 'letter:' + story.id + '.1.0'), null);
    assert.equal(advance(start, 'letter:' + story.id + '.0.2'), null);
    assert.equal(advance(start, 'letter:' + story.id + '.0.0.x'), null);
    assert.equal(advance(departure(story.stops[1], month), 'letter:' + story.id + '.0.1'), null);
    for (const offer of [0, 1]) for (const task of [0, 1]) {
      const prefs = { offer, task, transport: month % 2 ? 'cheap' : 'fast' };
      const plan = itinerary(start, story, prefs, ops);
      assert.ok(plan, story.id);
      assert.equal(plan.stops.length, 3);
      const { end, actions } = plan;
      assert.ok(end.day <= days + 1);
      assert.equal(start.log.length, 0);
      const finished = chapter(end, story);
      assert.equal(finished.ending, offer * 2 + task);
      assert.equal(finished.stage, 3);
      assert.ok(finished.events.every(row => readLetter(row).length === 2));
      endings.add(finished.text[0]);
      assert.deepEqual(resumeTour(ticket(end)), end);
      assert.equal(advance(end, actions.at(-1).action), null);
      assert.equal(resumeTour(ticket(end).replace('.2.0', '.2.1')), null);
      const first = advance(start, actions[0].action);
      assert.equal(first.coins, start.coins - story.offers[offer].cost);
      assert.equal(advance(first, actions[0].action), null);
      const second = follow(first, routes(first).get(story.stops[1]).fast, false);
      assert.equal(preview(second, 'letter:' + story.id + '.1.' + task).error, story.tasks[task].need);
      const ready = chapter(end, story).events[1];
      let cursor = start;
      for (const row of actions) {
        if (row === actions.at(-1)) assert.equal(cursor.at, story.stops[2]);
        if (row === ready) assert.ok(chapter(cursor, story)[story.tasks[task].need]);
        cursor = advance(cursor, row.action);
      }
      assert.deepEqual(cursor, end);
      count++;
    }
  }
  assert.equal(endings.size, 4);
  const late = { ...departure(story.stops[0], 5), day: 24 };
  assert.equal(itinerary(late, story, { offer: 0, task: 0, transport: 'cheap' }, ops), null);
}
console.log(count, 'letter routes,', ids.size * 4, 'branch endings, undo and replay checks passed');
