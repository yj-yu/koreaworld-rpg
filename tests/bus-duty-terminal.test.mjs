import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { create, FAR, nextStops, regionalRun, REACH, RUN } from '../public/jobs/bus.js';
import { joinTiles } from '../public/traffic-ext/bus-net.js';

function municipal(file, id) {
  const tile = JSON.parse(readFileSync(new URL('../public/bus/' + file + '.json', import.meta.url)));
  const route = joinTiles([tile]).get(id);
  assert.ok(route, id);
  return route;
}

// Use the real duty planner, without a fleet, rendering or a fallback stop graph.
function assign(lines, position) {
  const context = {
    st: {}, routes: () => lines,
    sample(edge, _, result) {
      result[0] = edge.x;
      result[1] = edge.z;
    }
  };
  const job = create(context, { me: () => position, show() {} });
  job.start();
  job.step(.1);
  const run = job.run;
  job.stop();
  return run;
}

for (const [file, id, expected] of [
  ['jeolla/t_-6_34', 'hampyeong:46', ['함평터미널', '구궤도버스앞', '대덕사거리', '대천저수지', '용촌']],
  // The first two calls at Yeongwol are too close to count as two duty stops.
  ['gangwon/t_16_5', 'yeongwol:gw-yeongwol-영월 ~ 문산리-11',
    ['영월교통차고지', '주공3.4차아파트', '주공2차아파트', '영월군청', '푸른사랑의원']]
]) {
  test(id + ' takes duty from the departure platform when standing at the return bay', () => {
    const route = municipal(file, id);
    const stops = route.stops, first = stops[0], last = stops.at(-1);
    assert.equal(last.name, first.name);
    assert.deepEqual(nextStops(stops, last.x, last.z).list, [last]);
    const distance = Math.hypot(first.x - last.x, first.z - last.z);
    assert.ok(distance > 0 && distance <= 60);
    const input = Object.freeze([...stops].reverse().map(Object.freeze));
    const result = regionalRun(input, last.x, last.z, RUN, route.turn);
    assert.equal(result.recovered, true);
    assert.equal(result.d, distance, 'route ranking uses the real boarding distance');
    assert.deepEqual(result.list.map(s => s.name), expected);
    assert.deepEqual(result.list, nextStops(stops, first.x, first.z).list);
    const run = assign([{ id, no: route.no, r: route }], last);
    assert.equal(run.no, route.no);
    assert.deepEqual(run.list, result.list);
    assert.equal(run.got, 0, 'planning cannot credit the return stop');
  });
}

const stop = (i, x, name = '정류장' + i, z = 0) => ({ i, x, z, name });
const loop = () => [stop(0, 36, '터미널', 48), stop(1, 300), stop(2, 600), stop(3, 900), stop(4, 0, '터미널')];
const unusable = result => assert.ok(!result || result.list.length < 3);

test('the platform radius is inclusive and independent of the strict pickup radius', () => {
  const stops = loop();
  assert.equal(regionalRun(stops, 0, 0).d, 60);
  stops[0].z += .01;
  unusable(regionalRun(stops, 0, 0));
  stops[0] = stop(0, 60, '터미널');
  assert.equal(regionalRun(stops, -839, 0).d, 899);
  unusable(regionalRun(stops, -840, 0));
});

test('a sign alone cannot bridge different stops, missing calls or an unreachable leg', () => {
  for (const change of [
    s => { s[0].name = '터미널건너편'; },
    s => { s[0].name = s[4].name = ''; },
    s => { s[0].via = 1; },
    s => { s[1].via = 1; },
    s => { s.splice(1, 1); },
    s => { s[1].x = s[0].x + FAR + 1; }
  ]) {
    const stops = loop();
    change(stops);
    unusable(regionalRun(stops, 0, 0));
  }
});

test('a replacement run may finish at a turnaround but cannot continue through it', () => {
  const stops = loop();
  unusable(regionalRun(stops, 0, 0, RUN, 1));
  assert.deepEqual(regionalRun(stops, 0, 0, RUN, 2).list, stops.slice(0, 3));
  assert.deepEqual(regionalRun(stops, 0, 0, 3).list, stops.slice(0, 3));
});

test('an existing three-stop run keeps its platform and order even if another is longer', () => {
  const stops = [...loop(), stop(5, -300), stop(6, -600)];
  assert.deepEqual(regionalRun(stops, 0, 0), nextStops(stops, 0, 0));
  assert.deepEqual(regionalRun(stops, 0, 0).list, stops.slice(4));
  assert.equal(regionalRun([], 0, 0), null);
});

test('coach, Seoul and sampled paths retain their original dead ends', () => {
  const stops = loop().map(s => ({ ...s, x: s.x + 70000 }));
  const pos = stops.at(-1);
  const id = 'hampyeong:46';
  const line = { id, no: '46', r: { id, stops } };
  assert.ok(assign([line], pos));
  for (const other of [
    { ...line, coach: true },
    { ...line, r: { ...line.r, coach: true } },
    { ...line, id: 'seoul:46', r: { id: 'seoul:46', stops } },
    { id, seq: stops.map(s => ({ ...s, sn: s.name, stopS: 1 })) }
  ]) assert.equal(assign([other], pos), null);
  assert.equal(assign([{ ...line, r: { id, stops: loop() } }], { x: 0, z: 0 }), null);
});

test('continuation never credits the same bay twice and still requires a separate departure bay', t => {
  const previous = globalThis.__game;
  t.after(() => {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  });
  for (const gap of [REACH - .1, REACH, REACH + .1]) {
    const stops = [
      stop(0, 70000 + gap, '터미널'), stop(1, 70300), stop(2, 70600),
      stop(3, 70900), stop(4, 70400), stop(5, 70000, '터미널')
    ];
    const line = { id: 'hampyeong:46', no: '46', r: { stops, turn: 2 } };
    const car = { pos: stops[3], speed: 0 };
    const st = { mode: 'drive', car };
    globalThis.__game = { st, fleet: { currentId: 'shuttle' } };
    const paid = [];
    const job = create({ st, routes: () => [line] }, { me: () => car.pos, show() {}, done: payout => paid.push(payout) });
    job.start();
    job.step(.1);
    assert.deepEqual(job.run.list, stops.slice(3));
    for (const point of stops.slice(3)) {
      car.pos = point;
      job.run.pass = []; // Empty platforms do not need avatars or a scene.
      job.frame(3.1);
    }
    assert.equal(paid.length, 1);
    assert.equal(paid[0].xp, 120);
    assert.deepEqual(job.run.list, stops.slice(gap < REACH ? 1 : 0, 3));
    assert.equal(job.run.got, 0);
    job.stop();
  }
});

test('the closest eligible departure wins even if an earlier branch is longer', () => {
  const stops = [
    stop(0, 50, '터미널'), stop(1, 200), stop(2, 400), stop(3, 650),
    stop(4, 20, '터미널'), stop(5, -200), stop(6, -400),
    stop(7, 10, '터미널'), stop(8, 0, '터미널')
  ];
  // The 10 m bay has no onward service. The 20 m bay beats the 50 m one.
  const result = regionalRun(stops, 0, 0, 3);
  assert.equal(result.d, 20);
  assert.deepEqual(result.list, stops.slice(4, 7));
});
