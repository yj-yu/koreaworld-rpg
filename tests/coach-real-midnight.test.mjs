import assert from 'node:assert/strict';
import test from 'node:test';
import { nextDeparture, quote, summary } from '../public/traffic-ext/coach-real-core.js';

test('the first listed fare wins for simultaneous departures across midnight', () => {
  const grades = ['일반', '심야우등', '우등'];
  const db = { grades, byName: new Map([['A', { i: 0 }], ['B', { i: 1 }]]) };
  const route = { kind: 'intercity', fares: new Map([[0, 7000], [1, 9900], [2, 8800]]) };
  const find = () => [route];
  for (const deps of [[0, 60, 60, 1440], [60, 60, 1440, 1440], [0, 0], [1440], [60, 60], []]) {
    route.deps = deps;
    route.grade = deps.map((_, i) => i % 3);
    for (const min of [-1, 0, 0.5, 60, 60.5, 1439, 1440, 1500]) {
      const waits = deps.map(time => ((time - min) % 1440 + 1440) % 1440);
      const i = waits.indexOf(Math.min(...waits));
      const next = nextDeparture(deps, min);
      assert.equal(next?.i ?? -1, i);
      const grade = route.grade[i] ?? 0;
      const fare = route.fares.get(grade);
      assert.equal(summary(route, min, grades).fare, fare);
      assert.deepEqual(quote(db, find, 'A', 'B', 'intercity', { min }),
        { n: fare, night: grade === 1, real: true });
    }
  }
});
