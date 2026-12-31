import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyTimes, decodeIndex, decodeRoutes, pairs, quote, ridIndex } from '../public/traffic-ext/coach-real-core.js';

const read = key => JSON.parse(readFileSync(new URL('../public/data/coach-real/' + key + '.json', import.meta.url)));
const db = decodeIndex(read('index'));
const all = db.files.flatMap(slug => decodeRoutes(read(slug), db, slug));
const find = pairs(all), byRid = ridIndex(all);
const name = id => db.nodes[id].names[0];

function vehicle(route, rid) {
  const r = { id: 'coach:' + rid, from: name(route.from), to: name(route.to) };
  assert.ok(applyTimes(r, db, byRid));
  return r;
}

test('Busan to Dongdaegu: a late tap on the last night service keeps its actual grade', () => {
  const route = all.find(r => r.rids.includes(248));
  const r = vehicle(route, 248);
  assert.deepEqual([r.from, r.to], ['부산', '동대구']);
  const tap = (run, age) => quote(db, find, r.from, r.to, 'highway', { min: 1321, run, age });
  const run = { r, key: r.id + '|1320,0' };
  assert.deepEqual(tap(run), { n: 14400, night: true, real: true });
  assert.equal(tap(run, 9).n, 7200);
  assert.equal(tap(run, 4).n, 0);
  const next = { n: 12000, night: false, real: true };
  assert.deepEqual(tap(), next);
  for (const key of ['coach:249|1320,0', 'coach:248|1319,0', 'coach:248|1320,1', 'coach:248|1.00,0.00,1320']) {
    assert.deepEqual(tap({ r, key }), next);
  }
  assert.deepEqual(tap({ ...run, r: { ...r, tago: 0 } }), next);
});

test('every timed assignment retains its fare after departure, including split routes and duplicate minutes', () => {
  let checked = 0;
  for (const route of all) {
    if (!route.deps.length) continue;
    for (const [slot, rid] of route.rids.entries()) {
      const r = vehicle(route, rid);
      const kind = route.kind === 'express' ? 'highway' : 'intercity';
      const counts = new Map();
      for (let i = slot; i < route.deps.length; i += route.rids.length) {
        const minute = route.deps[i], occurrence = counts.get(minute) || 0;
        counts.set(minute, occurrence + 1);
        for (const day of [-1, 0, 2]) {
          const key = r.id + '|' + (day * 1440 + minute) + ',' + occurrence;
          const fare = quote(db, find, r.from, r.to, kind, { min: minute + 1, run: { r, key } });
          assert.equal(fare.n, route.fares.get(route.grade[i]), key);
          assert.equal(fare.night, db.grades[route.grade[i]].startsWith('심야'), key);
        }
        checked++;
      }
    }
  }
  assert.ok(checked > 100);
});
