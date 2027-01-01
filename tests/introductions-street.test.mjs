import test from 'node:test';
import assert from 'node:assert/strict';
import {
  streets, works, walkers, nodes, sources, crossing, inspect, estimate, budget, inspectionSeconds,
} from '../public/god/introductions/street-course.js';
import {
  neighbourhood, plans, alternatives, cost, compare, design,
} from '../public/god/introductions/street-walk.js';

const all = new Set(Object.keys(works));
const none = new Set();

test('five contiguous segments, the direct corridor is 500 metres and each proposed fix has one site', () => {
  assert.equal(streets.length + 1, nodes.length);
  assert.equal(streets.reduce((n, links) => n + links[0].metres, 0), 500);
  assert.deepEqual(streets.flat().map(l => l.obstacle).filter(Boolean).sort(), [...all].sort());
  assert.equal(new Set(walkers.map(w => w.eye)).size, 3);
  assert.ok(sources.every(([url]) => new URL(url).hostname === 'news.seoul.go.kr'));
  for (const lanes of streets) {
    assert.equal(lanes.length, 3);
    for (const l of lanes) {
      assert.ok(l.metres >= l.signals.reduce((n, s) => n + s.width, 0));
      for (const s of l.signals) assert.ok(7 + estimate(s.width, 7) < s.period);
    }
  }
});

test('signal allowance, remaining green and start window are independent', () => {
  const s = streets[2][0].signals[0];
  assert.equal(crossing(s, 10, 20).green, 39);
  assert.equal(crossing(s, 8, 20).possible, false);
  assert.equal(crossing(s, 7, 20, true).green, 53);
  assert.equal(crossing(s, 7, 19, true).wait, 1);
  assert.equal(crossing(s, 7, 26, true).wait, 0);
  assert.equal(crossing(s, 7, 27, true).wait, 83);
  const short = streets[4][1].signals[0];
  assert.equal(crossing(short, 8, 33).wait, 0);
  assert.equal(crossing(short, 8, 34).wait, 83);
  assert.equal(crossing(short, 7, 32).possible, false);
});

test('every feasible crossing uses the earliest permitted second across repeated cycles', () => {
  for (const s of streets.flatMap(l => l.flatMap(v => v.signals))) {
    for (const { pace } of walkers) for (const extended of [false, true]) {
      for (let at = 0; at < s.period * 2; at++) {
        const green = 7 + Math.ceil(s.width * 10 / (extended ? 7 : s.rate));
        const duration = Math.ceil(s.width * 10 / pace);
        let enter;
        for (let cycle = -1; cycle <= 3 && enter == null; cycle++) {
          const start = cycle * s.period + s.offset;
          for (let t = start; t < start + 7; t++) {
            if (t >= at && t + duration <= start + green) { enter = t; break; }
          }
        }
        const view = crossing(s, pace, at, extended);
        assert.equal(view.possible, enter != null);
        if (view.possible) assert.equal(view.arrival, enter + duration);
      }
    }
  }
});

test('the second signal on the island starts from first arrival, crossing lengths are counted once', () => {
  const lane = streets[2][1];
  const view = inspect(walkers[1], lane, 11, none);
  assert.equal(view.lights[0].arrival, 34);
  assert.equal(view.lights[1].wait, 5);
  assert.equal(view.waiting, 5);
  assert.equal(view.arrival, 39 + 23 + 143);
});

test('reports save a check on later walks without fixing the physical obstacle', () => {
  const area = neighbourhood();
  assert.ok(area.start(0));
  assert.equal(area.report(0), false);
  assert.equal(area.move(0), false);
  assert.equal(area.look(0), true);
  assert.equal(area.look(0), false);
  assert.equal(area.snapshot().time, inspectionSeconds);
  assert.ok(area.report(0));
  assert.equal(area.report(0), false);
  assert.ok(area.move(0));
  area.leave();
  area.start(2);
  const view = area.snapshot();
  assert.equal(view.time, 0);
  assert.equal(view.options[0].blocked, true);
  assert.equal(area.move(0), false);
  assert.ok(area.move(1));
  assert.equal(area.snapshot().time, 24 + 88);
  assert.equal(area.snapshot().metres, 88);
  assert.equal(area.look(0), true);
  area.leave();
  area.start(2);
  area.move(1);
  assert.equal(area.snapshot().options[0], null);
});

test('every simulated route can be played with exactly the forecast time, distance, checks and waits', () => {
  for (const side of [0, 1, 2]) for (const start of [0, 15, 30, 45]) {
    const routes = plans(side, start, none, none);
    assert.ok(routes.length);
    for (const route of routes) {
      const area = neighbourhood();
      area.start(side, start);
      for (const i of route.path) {
        if (!area.snapshot().options[i]) area.look(i);
        assert.ok(area.move(i));
      }
      const trip = area.snapshot();
      assert.ok(trip.complete);
      assert.equal(trip.time, route.arrival);
      assert.equal(trip.metres, route.metres);
      assert.equal(trip.log.reduce((n, e) => n + (e.waiting || 0), 0), route.waiting);
      assert.equal(trip.log.filter(e => e.kind === 'check').length * inspectionSeconds, route.checks);
      assert.equal(area.move(0), false);
      assert.equal(area.look(0), false);
      assert.equal(area.report(0), false);
    }
  }
});

test('forecasts retain every distinct tradeoff and recompute from the latest inspection', () => {
  function frontier(routes) {
    return routes.filter(p => !routes.some(q => q.arrival <= p.arrival && q.metres <= p.metres && q.waiting <= p.waiting &&
      (q.arrival < p.arrival || q.metres < p.metres || q.waiting < p.waiting)));
  }
  const key = p => [p.arrival, p.waiting, p.metres].join('/');
  for (const side of [0, 1, 2]) {
    const routes = plans(side, 15, all, none);
    assert.deepEqual(alternatives(routes).map(key), [...new Set(frontier(routes).map(key))]);
  }
  const area = neighbourhood();
  area.start(2);
  area.look(0);
  area.move(1);
  area.look(0);
  const now = area.snapshot();
  const best = area.suggestions()[0];
  assert.equal(best.path.length, 4);
  assert.equal(best.arrival, plans(2, now.time, none, none, 1, new Set(['screen']))[0].arrival);
});

test('construction is locked until three distinct arrivals, never applies mid-trip or to unreported sites', () => {
  const area = neighbourhood();
  for (const side of [0, 0, 1, 2]) {
    assert.equal(area.change(new Set(['steps'])), false);
    area.start(side);
    if (!area.reports.has('steps')) {
      area.look(0);
      area.report(0);
    }
    for (const i of [1, 1, 2, 2, 2]) assert.ok(area.move(i));
    assert.equal(area.change(new Set(['steps'])), false);
    area.leave();
  }
  assert.equal(area.change(new Set(['screen'])), false);
  assert.equal(area.change(all), false);
  assert.equal(area.change(new Set(['steps'])), true);
  area.built.clear();
  area.reports.clear();
  area.complete.clear();
  assert.equal(area.complete.size, 3);
  assert.ok(area.reports.has('steps'));
  area.start(2);
  assert.equal(area.snapshot().options[0].fixed, true);
  assert.ok(area.move(0));
  area.leave();
  assert.ok(area.change(none));
  area.start(2);
  assert.equal(area.move(0), false);
});

test('all affordable street designs compared independently, including the empty plan', () => {
  assert.equal(cost(new Set(['toString'])), Infinity);
  assert.equal(compare(0, none, all), null);
  assert.equal(compare(0, none, new Set(['light'])), null);
  assert.deepEqual(design(0, none).chosen, none);
  for (const start of [0, 15, 30, 45]) {
    const scores = [];
    for (let mask = 0; mask < 2 ** all.size; mask++) {
      const choice = new Set([...all].filter((key, i) => (1 << i) & mask));
      if (cost(choice) > budget) continue;
      const savings = compare(start, all, choice).map(p => p.saving);
      assert.ok(savings.every(v => v >= 0));
      scores.push([Math.min(...savings), savings.reduce((a, b) => a + b), budget - cost(choice)]);
    }
    scores.sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
    const best = design(start, all);
    assert.deepEqual([best.min, best.total, best.left], scores[0]);
  }
});

test('invalid controls cannot advance time, grant completion or add reports', () => {
  const area = neighbourhood();
  for (const bad of [null, 0.5, -1, 3, NaN, '0', Infinity]) {
    assert.equal(area.start(bad), false);
    assert.equal(area.snapshot(), null);
  }
  assert.equal(area.start(0, -1), false);
  area.start(0);
  for (const bad of [null, 0.5, -1, 3, '0', Infinity]) {
    assert.equal(area.look(bad), false);
    assert.equal(area.move(bad), false);
    assert.equal(area.report(bad), false);
  }
  assert.equal(area.snapshot().time, 0);
  assert.equal(area.complete.size, 0);
  assert.equal(area.reports.size, 0);
});
