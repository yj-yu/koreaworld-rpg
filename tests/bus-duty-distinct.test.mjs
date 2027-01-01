import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { create, FAR, nextStops, regionalRun, RUN } from '../public/jobs/bus.js';
import { createBusService, distinctRegionalCalls } from '../public/traffic-ext/bus-service.js';
import { regionalCity } from './helpers/regional-city.mjs';

const stop = (i, x, name = '한전리') => ({ i, x: x + 90000, z: -60000, name });
const sample = (d = 500) => [stop(0, 0), stop(1, d), stop(2, d + 400, '도사리')];
const select = (stops, turn = 0) => regionalRun(stops, stops[0].x, stops[0].z, RUN, turn);
const line = (stops, id = 'yanggu:1', kind = 'rural') => ({ id, r: { id, kind, stops } });

test('only consecutive, distinct, reachable platforms can complete a duty', () => {
  for (const d of [99.999, 100, FAR, FAR + .001]) {
    const stops = sample(d);
    assert.equal(!!select(stops).separate, d >= 100 && d <= FAR);
  }
  const calls = sample();
  assert.deepEqual(select(calls, 2).list, calls);
  assert.deepEqual(regionalRun([...calls].reverse(), calls[0].x, calls[0].z).list, calls);
  assert.deepEqual(nextStops(calls, calls[0].x, calls[0].z).list, [calls[0], calls[2]]);
  for (const change of [
    s => { s[1].i++; },
    s => { s[0].name = s[1].name = '공공시설'; },
    s => { s[0].name = s[1].name = '   '; },
    s => { s[1].via = 1; },
    s => { s[1].x = Infinity; },
    s => { s[2].x = s[0].x + 20; },
  ]) {
    const s = sample();
    change(s);
    assert(select(s).list.length < 3);
  }
  assert(select(calls, 1).list.length < 3);
  const repeated = [stop(0, 0), stop(1, 115), stop(2, 130), stop(3, 300)];
  assert.deepEqual(select(repeated).list.map(s => s.i), [0, 1, 3]);
});

function start(routes, point) {
  const paid = [];
  const car = { pos: point, speed: 0 };
  const st = { mode: 'drive', car };
  const job = create({ st, routes: () => routes }, {
    me: () => car.pos, show() {}, done: result => paid.push(result), lost() {},
  });
  job.start();
  job.step(.1);
  return { job, paid, car };
}

test('existing destinations, rankings and loop departures take precedence', () => {
  const stops = sample();
  const complete = [...stops, stop(3, 1400, '마을회관'), stop(4, 1800, '시장'), stop(5, 2150, '역')];
  assert.deepEqual(select(complete), nextStops(complete, complete[0].x, complete[0].z));
  const loop = [stop(0, 30), stop(1, 300, 'A'), stop(2, 550, 'B'), ...stops.map(s => ({ ...s, i: s.i + 3 }))];
  const departure = regionalRun(loop, stops[0].x, stops[0].z, RUN, 2);
  assert(departure.recovered);
  assert.deepEqual(departure.list, loop.slice(0, 3));
  const other = [stop(0, 500, 'A'), stop(1, 800, 'B'), stop(2, 1250, 'C')];
  const { job } = start([line(stops), line(other, 'yanggu:2')], stops[0]);
  assert.deepEqual(job.run.list, other);
  job.rest().acts[0][2]();
  assert.deepEqual(job.run.list, stops);
  job.stop();
});

test('no new coach, airport or Seoul duties', () => {
  const stops = sample();
  for (const route of [line(stops, 'seoul:1'), line(stops, 'kr:1', 'airport'),
    line(stops, 'kr:2', 'intercity'), line(stops, 'kr:3', 'highway'), { ...line(stops), coach: true }]) {
    const { job } = start([route], stops[0]);
    assert.equal(job.run, null);
    job.stop();
  }
});

test('Gangwon survey platforms are separate calls on real regional street graphs', async t => {
  const read = p => JSON.parse(readFileSync(new URL('../public/' + p, import.meta.url)));
  const { origin } = read('chunks/manifest.json');
  const city = await regionalCity({ survey: false, limits: false });
  t.after(() => city.close());
  for (const [x, z, id, row, name] of [
    [91552.8, -65200.3, 'yanggu:43301003', 13, '한전리'],
    [102297.4, 17448.5, 'hoengseong:43802015', 57, '안흥2리'],
  ]) {
    await city.go([x, z]);
    const service = createBusService({ origin, get: async path => read(path) });
    t.after(() => service.dispose());
    service.load(x, z);
    await settle();
    const { routes } = service.plan(city.graph, city.seoul.edges, city.graph.edges.length, x, z, 1800);
    const passes = routes.filter(p => p.id === id);
    const pass = passes.find(p => p.calls.some(c => c.i === row));
    assert(pass);
    const { job, paid, car } = start(passes, { x, z });
    const calls = job.run.list;
    assert(nextStops(pass.r.stops, x, z).list.length < 3);
    assert.deepEqual(calls.map(s => s.i), [row, row + 1, row + 2]);
    assert.equal(calls[0].name, name);
    assert(distinctRegionalCalls(pass.r, calls[0], calls[1]));
    assert(calls.every(s => pass.calls.some(c => c.i === s.i)));
    assert.equal(new Set(calls.map(s => pass.calls.find(c => c.i === s.i).e)).size, 3);
    const prior = globalThis.__game.fleet;
    globalThis.__game.fleet = { currentId: 'shuttle' };
    try {
      for (const point of calls) {
        car.pos = point;
        job.run.pass = []; // no pedestrians needed to simulate servicing the platform
        job.frame(3.1);
      }
      assert.equal(paid.length, 1);
      assert.equal(paid[0].xp, 120);
    } finally {
      globalThis.__game.fleet = prior;
      job.stop();
    }
  }
});
