import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions } from '../public/god/introductions/city-calendar.js';
import { meetMissions, meetPlans } from '../public/god/introductions/city-meet.js';
import { teamBook, replayTeam } from '../public/god/introductions/city-team-book.js';
import { invitationRound, invitationLoops } from '../public/god/introductions/city-invitations.js';
import { planOuting, nextOutingStep, outingPage, objectives } from '../public/god/introductions/city-outing.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens, routines.rel, [], calendar(routines));
const pairs = await meetMissions(graph, await dayMissions(graph, 0));

// Expand every pair of return loops without departure caching, ranking
// helpers or pruning. Count fares from the individual trips.
function exhaustive(pair) {
  const results = [];
  for (const plan of meetPlans(graph, pair)) {
    const events = plan.paths.flatMap((path, i) => path.map(key => [i, key]));
    const meeting = replayTeam(graph, pair, events);
    const round = invitationRound(graph, pair, meeting);
    const loops = invitationLoops(round).map(l => l.state);
    for (const a of loops) {
      for (const b of loops) {
        const guests = [...a.log, ...b.log].map(m => m.to);
        if (new Set(guests).size !== guests.length) continue;
        const rides = [...a.log, a.homeward, ...b.log, b.homeward].filter(m => m.ride).length;
        if (rides > meeting.left + 2) continue;
        results.push({
          guests: guests.length, end: Math.max(a.time, b.time), gap: Math.abs(a.time - b.time),
          used: rides + meeting.score.used, walk: meeting.score.walk + a.walk + b.walk,
          departure: meeting.score.end,
        });
      }
    }
  }
  return results;
}

test('joint recommendation agrees with every valid combination for each goal and party size', async () => {
  for (const i of [0, 2, 3, 4, 5, 6, 8, 12]) {
    const rows = exhaustive(pairs[i]);
    for (const minimum of [2, 3, 4]) {
      for (const goal of objectives) {
        const order = [goal, 'guests', 'end', 'used', 'walk', 'gap', 'departure'];
        const best = rows.filter(r => r.guests >= minimum).sort((a, b) =>
          order.map(k => (k === 'guests' ? -1 : 1) * (a[k] - b[k])).find(n => n) ?? 0)[0];
        const actual = await planOuting(graph, pairs[i], { minimum, goal });
        if (!best) assert.equal(actual, null);
        else {
          const { departure, ...score } = best;
          assert.deepEqual(actual.score, score);
          assert.equal(actual.meeting.result.end, departure);
        }
      }
    }
  }
});

test('guide both parties in arbitrary order without skipping steps or inventing tickets', async () => {
  for (const goal of objectives) {
    const pair = pairs[2];
    const plan = await planOuting(graph, pair, { goal });
    const parent = teamBook(graph, pair);
    for (const [i, route] of [plan.meeting, plan.delivery].entries()) {
      const book = i ? parent.openInvitations() : parent;
      const total = route.paths.flat().length;
      for (let j = 0; j < total; j++) {
        const step = nextOutingStep(route.paths, book.snapshot().events, i);
        assert.equal(step.rewind, 0);
        assert.equal(step.complete, false);
        assert.ok(book.move(step.side, step.key));
      }
      const view = book.snapshot();
      assert.ok(nextOutingStep(route.paths, view.events, 0).complete);
      assert.deepEqual(view.score, i ? route.score : route.result);
    }
    assert.equal(plan.score.walk, parent.snapshot().score.walk + parent.continuation().snapshot().score.walk);
    assert.equal(plan.score.used, parent.snapshot().score.used + parent.continuation().snapshot().score.used);
  }
});

test('if an interleaved turn differs, repair preserves every prior compatible choice', () => {
  const paths = [['a', 'b'], ['c', 'd']];
  const events = [[1, 'c'], [0, 'a'], [1, 'wrong'], [0, 'b']];
  const tip = nextOutingStep(paths, events, 1);
  assert.deepEqual(tip, { rewind: 2, keep: 2, side: 1, key: 'd', complete: false });
  assert.equal(events.length, 4);
  const next = nextOutingStep(paths, [...events.slice(0, 2), [1, 'd']], 1);
  assert.equal(next.side, 0);
  assert.equal(next.key, 'b');
});

test('respect custom limits at the meetup and report no plan for impossible parties', async () => {
  const pair = pairs[2];
  assert.equal(await planOuting(graph, pair, { limits: { end: 1 } }), null);
  assert.equal(await planOuting(graph, pair, { minimum: 5 }), null);
  assert.equal(await planOuting(graph, pair, { goal: 'unknown' }), null);
  const plan = await planOuting(graph, pair);
  const { end, walk, used, gap } = plan.meeting.result;
  const same = await planOuting(graph, pair, { limits: { end, walk, used, gap } });
  assert.deepEqual(same.score, plan.score);
});

test('search the requested eight entries in order, yield, and stop on cancellation', async () => {
  const indices = pairs.map((_, i) => i).reverse();
  const page = await outingPage(graph, pairs, indices, indices.length - 3, {});
  assert.deepEqual(page.map(p => p.index), [2]);
  const controller = new AbortController();
  let progress = 0;
  await assert.rejects(outingPage(graph, pairs, indices, 0, {
    signal: controller.signal,
    progress: n => { progress = n; controller.abort(); },
  }), { name: 'AbortError' });
  assert.equal(progress, 1);
  const second = new AbortController();
  await assert.rejects(planOuting(graph, pairs[0], {
    signal: second.signal, pause: () => second.abort(),
  }), { name: 'AbortError' });
});
