import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { officialRoutes } from '../scripts/bus/lib.mjs';
import { uljinToHosan } from '../scripts/bus/cities/uljin-hosan.mjs';
import { dayOf, departures, joinTiles } from '../public/traffic-ext/bus-net.js';

const read = f => JSON.parse(readFileSync(new URL('../'+f, import.meta.url)));
const city = read('data/bus/routes/gyeongbuk/uljin.json');
const id = '372000149';
const matches = officialRoutes().filter(row => row.city === '울진군' &&
  row.from === '울진여객' && row.to === '호산' && /\(12\)/.test(row.no));
const [record] = matches;
const row = city.routes.find(line => line.id === '12-5');
const stop = n => {
  const [id, name, lat, lon] = city.stops[n];
  return { id, name, lat, lon };
};

test('Uljin to Hosan uses the registered platform and one departure on all seven days', () => {
  assert.equal(matches.length, 1);
  assert.equal(record.id, id);
  assert.deepEqual(record.daily, ['07:00', '07:00', 1]);
  assert.deepEqual([row.no, row.from, row.to], ['12', '울진여객', '호산']);
  assert.deepEqual(row.wd, ['07:00']);
  assert.deepEqual(row.est, ['stops']);
  const ids = row.stops.map(n => stop(n).id);
  assert.equal(ids.length, 22);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([ids[0], ids.at(-1)], [record.fromId, record.toId]);
  const tiles = [5,6,7].map(n => read('public/bus/gyeongbuk/t_26_'+n+'.json'));
  const route = joinTiles(tiles).get('uljin:12-5');
  assert.equal(route.est, 1);
  assert.deepEqual(route.stops.map(s => s.name), row.stops.map(n => stop(n).name));
  for (let i=0; i<7; i++) assert.deepEqual([...departures(dayOf(route, i))], [420]);
  const origin = route.stops[0];
  const [x,z] = [(stop(row.stops[0]).lon-126.978)*88237.38064104556,
    (37.5665-stop(row.stops[0]).lat)*110950];
  assert(Math.hypot(origin.x-x, origin.z-z) < 10);
  assert(route.stops.every((s,i) => s.i === i && (!i || s.d > route.stops[i-1].d)));
});

test('a merged service, competing calendar or incorrect source cannot replace the origin', () => {
  const stops = row.stops.map(stop);
  const byId = new Map(stops.map(s => [s.id,s]));
  const former = city.stops.findIndex(s => s[0] === 'TSB372000019');
  const guessed = { ...row, stops: [stop(former), ...stops.slice(1)],
    wd: ['06:58', '13:58', 2], est: ['hours', 'runs', 'stops'] };
  const group = { tag:'off', days:[null], record };
  const apply = (g, r=guessed) => uljinToHosan(r,g,byId);
  assert.deepEqual(apply(group), {...row, stops});
  assert.equal(guessed.stops[0].id, 'TSB372000019');
  assert.throws(() => apply({...group,days:[null,null]}));
  assert.throws(() => apply(group, {...guessed,turn:8}));
  for (const change of [{id:'372000150'}, {toId:'TSB256000436'}, {sat:record.daily},
    {daily:['07:00','13:58',2]}, {daily:null}]) {
    assert.throws(() => apply({...group,record:{...record,...change}}));
  }
});
