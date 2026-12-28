import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { createBusService } from '../public/traffic-ext/bus-service.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)));
const { origin } = read('chunks/manifest.json');
const edge = id => ({ id, L: 200, pts: [0, 0, 200, 0], cumLen: [0, 200] });
const tick = (service, want, hour, real = true) => service.tick({
  hour, real, want, x: 0, z: 0, dt: .5, fleet: [], spare: () => false
});

// Build a short snapped pass, leaving the actual dispatcher, headway,
// candidate ranking, door rules and vehicle ownership in service code.
function route(id, seq, wd, coach = false) {
  const calls = seq.map((e, i) => ({ e, i, k: i, d: i * 200, a: i * 200 + 100 }));
  return {
    id, r: { id, wd }, calls, coach, end: 1, seq, v: 5,
    arc: seq.map((_, i) => i * 200), stop: new Map(calls.map(c => [c.e, c]))
  };
}

test('an earlier alighting-only bus does not take the first pickup slot', () => {
  const service = createBusService({ origin, get: () => [] });
  const first = edge(0), stop = edge(1), last = edge(2);
  const drop = route('arrival', [first, stop], [540]);
  const pickup = route('through', [first, stop, last], [540]);
  // Both trips are in range. The one terminating here arrives first.
  drop.calls[1].a = 260;
  drop.calls[1].d = 160;
  service.passes.push(drop, pickup);
  tick(service, stop, 9);
  assert.deepEqual(service.due(stop).map(d => d.pass.id), ['through']);
  assert.equal(service.waiting.length, 2);
  assert.equal(service.waiting[0].k, 1);
  assert.equal(service.waiting[1].wait, Infinity);
  const bus = { kind: 'blueBus' };
  assert.ok(service.start(bus, true));
  assert.equal(bus.krt, 1);
  assert.equal(service.at(bus, stop).takes, true);
  assert.deepEqual(service.at({ krt: 0 }, stop), { takes: false, drops: true });
  service.dispose();
});

test('a real coach only offers destinations ahead of the current waiting stop', async () => {
  // Use the baked call order and timetable. Only road geometry is synthetic.
  const ix = read('bus/coach/index.json');
  const order = ['보성', '벌교', '정안휴게소', '서울호남'];
  const row = ix.r.find(r => r[2].map(k => ix.s[k][0]).join('|') === order.join('|'));
  assert.ok(row);
  const service = createBusService({ origin, get: url =>
    url === 'bus/coach/index.json' ? { ...ix, t: [] } : [] });
  service.load(0, 0);
  await settle();
  const seq = order.map((_, i) => edge(i));
  const pass = route('coach', seq, row[4], true);
  pass.r.calls = row[2];
  pass.r.stops = order.map((name, i) => ({ name, i }));
  service.passes.push(pass);
  service.wish = order[1];
  tick(service, seq[0], 8);
  assert.ok(service.goesTo(pass));
  assert.ok(service.due(seq[0]).length);
  assert.deepEqual(service.due(seq[2]), []);
  tick(service, seq[2], 8);
  assert.equal(service.goesTo(pass), false);
  service.wish = order[3];
  assert.ok(service.goesTo(pass));
  tick(service, seq[3], 8);
  assert.equal(service.goesTo(pass), false);
  service.dispose();
});

test('every coach itinerary rejects earlier stops and keeps later ones', async () => {
  const ix = read('bus/coach/index.json');
  const service = createBusService({ origin, get: url =>
    url === 'bus/coach/index.json' ? { ...ix, t: [] } : [] });
  service.load(0, 0);
  await settle();
  let forward = 0, backward = 0;
  for (const [id, row] of ix.r.entries()) {
    const names = row[2].map(k => ix.s[k][0]);
    // Time and geometry are stand-ins here. Only the order matters.
    const pass = route('coach-' + id, names.map((_, i) => edge(i)), [380], true);
    pass.r.calls = row[2];
    pass.r.stops = names.map((name, i) => ({ name, i }));
    service.passes[0] = pass;
    for (let i = 0; i < names.length - 1; i++) {
      tick(service, pass.seq[i], 9);
      for (let j = 0; j < names.length; j++) {
        if (i === j) continue;
        service.wish = names[j];
        assert.equal(service.goesTo(pass), j > i, pass.id + ': ' + names[i] + ' → ' + names[j]);
        if (j > i) forward++;
        else backward++;
      }
    }
  }
  assert.ok(forward > 10000 && backward > 4000);
  service.dispose();
});
