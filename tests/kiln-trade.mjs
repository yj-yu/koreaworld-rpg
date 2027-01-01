import assert from 'node:assert/strict';
import { commissions } from '../public/journey/kiln/commissions.js';
import { calendar } from '../public/journey/kiln/village/stories.js';
import { almanac } from '../public/journey/kiln/village/almanac.js';
import { quote, initial, replay } from '../public/journey/kiln/village/year.js';
import { clock, district, closing, crossing, room } from '../public/journey/kiln/trade/district.js';
import { leave, advance, trace, action, parse, settle } from '../public/journey/kiln/trade/round.js';
import { choices, guide, stacks, offers, goals } from '../public/journey/kiln/trade/planner.js';
import { desk } from '../public/journey/kiln/trade/desk.js';

// An independent timetable. Expand every half hour explicitly, including
// voluntary waits at every location. No pruning by earliest arrival.
function timetable(map, rack) {
  const minutes = Array.from({ length: closing + 1 }, () => new Set());
  const times = new Map();
  minutes[0].add(0);
  for (let t = 0; t < closing; t++) {
    for (const code of minutes[t]) {
      const at = code % 10, mask = Math.floor(code / 10);
      const sold = mask.toString(2).replaceAll('0', '').length;
      const stall = map.stalls[at];
      minutes[t + 1].add(code);
      if (stall && t >= stall.open && t < stall.close &&
          stall.shape === rack[rack.length - sold - 1] && !((map.closed | mask) & (1 << at))) {
        minutes[t + 1].add(code + (1 << at) * 10);
      }
      for (const edge of map.links[at]) {
        const arrival = t + edge.time;
        if (arrival > closing || t % edge.period !== edge.first) continue;
        if (edge.to) minutes[arrival].add(mask * 10 + edge.to);
        else if (sold === rack.length) times.set(mask, Math.min(times.get(mask) ?? Infinity, arrival));
      }
    }
  }
  return times;
}

const row = { name: 'Dock', x: 111, z: 83 };
const book = { row, orders: commissions(row) };
const plan = calendar(book, 0);
assert.equal(clock(0), '07:00');
assert.equal(clock(closing), '18:00');
let routeCount = 0, samples = 0, impossible = 0, waiting = 0, detours = 0;
for (let village = 0; village < 4; village++) {
  const region = calendar(book, village);
  for (let month = 0; month < 12; month++) {
    const state = { ...initial(region), month, finished: [3, 3, 3] };
    const map = district(region, state);
    for (const edges of map.links) {
      for (const edge of edges) {
        for (let n = 0; n < closing; n++) {
          const passage = crossing(edge, n);
          assert.equal(passage.depart % edge.period, edge.first);
          assert.ok(passage.wait < edge.period && passage.depart >= n);
          assert.ok(passage.arrival <= crossing(edge, n + 1).arrival);
        }
      }
    }
    // Cover every distinct weather / opening phase, and each actual
    // calendar with all single-piece loads.
    const list = stacks(map);
    const index = new Map(list.map(entry => [entry.rack.join(''), entry]));
    for (const goal of goals) {
      const [best] = offers(list, goal);
      if (goal === 'early') assert.equal(best.time, Math.min(...list.flatMap(r => r.routes.map(c => c.time))));
      else assert.equal(best.gains[goal], Math.max(...list.flatMap(r => r.routes.map(c => c.gains[goal]))));
    }
    for (let n = 1; n <= 3; n++) {
      for (let k = 0; k < 3 ** n; k++) {
        const rack = Array.from(k.toString(3).padStart(n, '0'), Number);
        const entry = index.get(rack.join(''));
        const routes = entry?.routes ?? [];
        if (village === 0 || n === 1 || k === month) {
          const oracle = timetable(map, rack);
          assert.deepEqual(new Map(routes.map(r => [r.mask, r.time])), oracle);
          samples++;
        }
        if (!entry) {
          impossible++;
          assert.equal(guide(map, rack, '', 'coins'), null);
          continue;
        }
        for (const route of routes) {
          const run = trace(map, rack, route.path);
          assert.ok(run.state.done);
          assert.equal(run.state.time, route.time);
          assert.equal(run.state.rack.length, 0);
          assert.equal(run.state.mask, route.mask);
          const stalls = run.events.filter(event => event.stall).map(e => e.stall);
          assert.deepEqual(stalls.map(s => s.shape), rack.slice().reverse());
          const payout = settle(region, state, action(rack, route.path));
          assert.deepEqual(payout.receipt.gains, run.state.gains);
          assert.equal(payout.next.sold, rack.length);
          assert.equal(payout.next.finished.reduce((a, b) => a + b), 9 - rack.length);
          for (const id of ['coins', 'water', 'wood', 'clay']) {
            assert.equal(payout.next[id] - state[id], stalls.reduce((sum, stall) => sum + (stall.reward[id] ?? 0), 0));
          }
          assert.equal(settle(region, payout.next, action(rack, route.path)), null);
          assert.equal(trace(map, rack, route.path + '1'), null);
          if (run.events.some(event => event.wait)) waiting++;
          routeCount++;
        }
      }
    }
    const load = [0];
    for (const edge of map.links[0]) {
      const path = String(edge.to);
      const hint = guide(map, load, path, 'early');
      if (!hint.undo && hint.time > guide(map, load, '', 'early').time) detours++;
      assert.ok(trace(map, load, path.slice(0, path.length - hint.undo) + hint.path).state.done);
    }
  }
}
assert.ok(impossible && waiting);
const map = district(plan, { ...initial(plan), finished: [1, 1, 1] });
assert.equal(district(plan, { month: 12 }), null);
for (const bad of [[], [1, 1], [0, 1, 2, 0], [-1], ['2'], [3], [NaN]]) assert.equal(leave(map, bad), null);
assert.equal(room(map, []), true);
for (const bad of [null, {}, 'trip-3-1x0', 'trip-0-10', 'trip-0-xx', 'trip-0-1x0x', 'trip-0-' + '1'.repeat(23)]) {
  assert.equal(settle(plan, initial(plan), bad), null);
}
assert.equal(parse('trip-0-1x0-extra'), null);
const root = leave(map, [0]);
assert.equal(advance(map, root, 'x').reason, 'home');
assert.equal(advance(map, root, '3').reason, 'road');
assert.equal(advance(map, advance(map, root, '1').next, '0').reason, 'loaded');
assert.deepEqual(choices(map, null), []);
assert.equal(trace(map, [0], 'wwww').state.time, 4);
assert.equal(trace(map, [0], 'wwwww'), null);
assert.equal(trace(map, [0], '1w'), null);
const stray = trace(map, [0], '1212121212');
assert.ok(stray && guide(map, [0], '1212121212', 'early').undo > 0);

let saved = null;
const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
const log = almanac(book, storage);
for (const move of ['shape0', 'dry', 'fire0']) assert.ok(log.enqueue(move));
assert.ok(log.commit());
const base = log.current().past.state;
const office = desk(log.plan, base);
assert.equal(office.setGoal('bad'), false);
assert.ok(office.setGoal('coins'));
const offer = office.sample()[0];
assert.ok(office.edit(offer.rack));
assert.equal(office.submit(log), false);
for (const key of offer.path) assert.ok(office.move(key));
assert.equal(office.edit([]), false);
assert.ok(office.back());
assert.ok(office.forward());
assert.equal(office.hint(), null);
assert.ok(office.submit(log));
assert.equal(office.submit(log), false);
assert.equal(log.current().past.state.sold, 0);
assert.ok(log.current().draft.state.sold);
assert.ok(log.commit());
const recorded = log.current().past.state;
assert.deepEqual(almanac(book, storage).current().past.state, recorded);
assert.ok(log.seek(3));
assert.deepEqual(log.current().past.state, base);
assert.ok(log.seek(4));
assert.deepEqual(log.current().past.state, recorded);
const act = log.page.turns.at(-1);
assert.equal(quote(log.plan, recorded, act).reason, 'closed');
assert.equal(replay(log.plan, [act]), null);
const broken = JSON.parse(saved);
broken.data.books[0].turns[3] = act + 'x';
saved = JSON.stringify(broken);
const kept = saved;
const cautious = almanac(book, storage);
assert.equal(cautious.storageMode, 'protected');
cautious.enqueue('rest');
assert.equal(saved, kept);
console.log('Pottery rounds', samples, 'timetables,', routeCount, 'routes,', waiting, 'with waits,', impossible, 'unreachable stacks,', detours, 'slower detours');
