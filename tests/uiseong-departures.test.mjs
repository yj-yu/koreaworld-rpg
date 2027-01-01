import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { dailyLookup, useDaily } from '../scripts/bus/apply-daily.mjs';
import { officialRoutes } from '../scripts/bus/lib.mjs';

const city = JSON.parse(readFileSync(new URL('../data/bus/routes/gyeongbuk/uiseong.json', import.meta.url)));
const rows = officialRoutes().filter(r => r.city === '의성군');
const from = city.stops.findIndex(s => s[0] === 'TSB362000018');
const to = city.stops.findIndex(s => s[0] === 'TSB362001118');
const line = city.routes.find(r => r.id === '781-1');
const other = city.routes.find(r => r.id === '781-1-1');
const points = city.stops.map(([id, name, lat, lon]) => ({id, name, lat, lon}));

test('Angye to Dain services retain their own last departure and registration', () => {
  const match = dailyLookup(rows, points)(city);
  for (const [no,id,clock] of [
    ['781','362000042','18:40'], ['781-1','362000041','17:20'],
    ['781-2','362000044','06:35'], ['781-3','362000043','14:20']
  ]) {
    const candidates = city.routes.filter(r => r.no === no && r.stops[0] === from && r.stops.at(-1) === to);
    assert.equal(candidates.length,1);
    const [r] = candidates;
    assert.equal(r.dailyId,id);
    assert.deepEqual(r.wd,[clock]);
    assert.deepEqual(r.est,['stops']);
    assert.deepEqual(JSON.parse(JSON.stringify(useDaily(r,match.get(r.id)))),r);
  }
});

test('Uiseong does not borrow a timetable from another suffix or an ambiguous origin', () => {
  const raw = rows.filter(r => ['362000042','362000041'].includes(r.id));
  const guess = r => ({ ...r, dailyId:undefined, est:['stops','hours','runs'] });
  const service = (list, routes, cityName=city.city) =>
    dailyLookup(list,points)({...city, city:cityName, routes});
  const a = guess(line), b = guess(other);
  assert.equal(service(raw,[a,b]).size,2);
  for (const patch of [{daily:null}, {daily:['06:00','16:00',3]}, {sat:['07:00','07:00',1]}]) {
    const altered = raw.map(r => r.no === a.no ? {...r,...patch} : r);
    assert.deepEqual([...service(altered,[a,b]).keys()],[b.id]);
  }
  const extra = {...raw.find(r => r.no === a.no),id:'362099999'};
  assert.deepEqual([...service([...raw,extra],[a,b]).keys()],[b.id]);
  assert.deepEqual([...service(raw,[a,b,{...a,id:'extra'}]).keys()],[b.id]);
  const elsewhere = raw.map(r => ({...r,city:'다른군'}));
  assert.equal(service(elsewhere,[a,b],'경북 다른군').size,0);
});
