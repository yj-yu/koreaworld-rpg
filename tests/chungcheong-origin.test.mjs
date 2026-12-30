import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { officialRoutes } from '../scripts/bus/lib.mjs';
import { originSchedule } from '../scripts/bus/cities/origin-schedule.mjs';
import { packedDays } from '../scripts/bus/packed-days.mjs';
import { dayOf } from '../public/traffic-ext/bus-net.js';

// TS 15150451, 2026-07-16. The last bus at the other end leaves later.
const rows = ['평일','토요일','공휴일'].map((day,i) => ({
  '노선 아이디':'294000388', '요일':day, '일일운행횟수':i?'1':'3',
  '기점첫차출발시각':'07:45', '기점막차출발시각':i?'07:45':'15:55',
  '종점첫차출발시각':'08:00', '종점막차출발시각':i?'08:00':'16:10'
}));
const read = p => JSON.parse(readFileSync(p));
const input = read('data/bus/routes/chungcheong/buyeo.json');
const registry = officialRoutes().filter(r => r.city === '부여군');
const line = input.routes.find(r => r.id === 'K294000388');
const {id,no,from,to} = line;
const stops = line.stops.map(i => ({id:input.stops[i][0],name:input.stops[i][1]}));
const leg = {id,no,from,to,stops};
const service = originSchedule(leg, registry, () => rows);
assert.deepEqual(service, {wd:['07:45','15:55',3],sat:['07:45'],sun:['07:45']});
assert.deepEqual(originSchedule(leg, registry.toReversed(), () => rows), service);
for (const k of Object.keys(service)) assert.deepEqual(line[k], service[k]);
for (const change of [{id:'K294000145'}, {turn:3}, {wd:['09:00']}, {stops:stops.toReversed()}, {id:'other'}])
  assert.equal(originSchedule({...leg,...change}, registry, assert.fail), undefined);
const exact = registry.find(r => r.id === id.slice(1));
for (const extra of [exact, {...exact,id:'other'}])
  assert.equal(originSchedule(leg, [...registry,extra], assert.fail), undefined);
for (const raw of [rows.slice(0,2), [rows[0],rows[1],rows[1]], [{...rows[0],'일일운행횟수':'1'},...rows.slice(1)]])
  assert.throws(() => originSchedule(leg,registry,() => raw), /Review TS/);

const pack = read('public/data/regional-transit/kr-chungcheong-buyeo.json');
assert.deepEqual(pack.routes.find(r => r.id === 'buyeo-'+id).service, {...service,est:['stops']});
const tile = read('public/bus/chungcheong/t_-1_17.json');
const packed = tile.r.find(r => r[0] === 'buyeo:'+id).slice(7,10);
assert.deepEqual(packed, packedDays(service,'chungcheong'));
const [wd,sat,sun] = packed;
for (let i=0;i<7;i++) assert.deepEqual(dayOf({wd,sat,sun},i), i===6 || i===0 ? [465,465,1] : [465,955,3]);
console.log('Chungcheong branch origin times, exclusions, pack and tile passed');
