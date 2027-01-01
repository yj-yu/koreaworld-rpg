import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dailyLookup} from '../scripts/bus/apply-daily.mjs';
import {officialRoutes} from '../scripts/bus/lib.mjs';
import {weekendClock} from '../scripts/bus/county-clocks.mjs';

const data = place => JSON.parse(readFileSync(new URL('../data/bus/routes/'+place+'.json',import.meta.url)));
const table = officialRoutes();
const lookup = dailyLookup();
const buyeo = data('chungcheong/buyeo');

test('Buyeo applies the full branch number and refuses a substituted terminal', () => {
  const matches = lookup(buyeo);
  for (const [id,clock] of [
    ['294000417','12:05'], ['294000202','07:38'], ['294000130','15:10 17:38'],
    ['294000252','16:13'], ['294000320','15:55'], ['294000341','14:00']
  ]) {
    const line = buyeo.routes.find(r=>r.dailyId===id);
    assert.equal(matches.get(line.id).id,id);
    assert.equal(line.wd.join(' '),clock);
  }
  for (const id of ['29013050','29013046','29013005']) assert.ok(!matches.has(id));
  assert.deepEqual(buyeo.routes.find(r=>r.id==='K294000388').wd,['07:45','15:55',3]);
});

test('Goesan uses the origin even when the return leaves later', () => {
  const area = data('chungcheong/goesan');
  const matches = lookup(area);
  for (const [id,time] of [['280000030','06:30'],['280000057','06:10']]) {
    const row = area.routes.find(r=>r.id==='K'+id);
    assert.equal(matches.get(row.id).id,id);
    assert.deepEqual(row.wd,[time]);
  }
});

test('Saturday and holiday overrides cannot replace a working day or a different platform', () => {
  const result = new Map();
  lookup(buyeo,result);
  assert.equal(result.size,1);
  const row = result.get('guess-29013286');
  assert.deepEqual(row.wd,['06:40','15:30',2]);
  assert.deepEqual(row.sat,['18:30']);
  assert.deepEqual(row.sun,['18:30']);
  const source = table.find(r=>r.id==='294000443');
  for (const patch of [{fromId:source.toId}, {sat:null}, {sun:null}, {wd:source.sun}, {id:'294000444'}]) {
    assert.equal(weekendClock(row,{...source,...patch}),undefined);
  }
  assert.equal(weekendClock({...row,sat:['19:00']},source),undefined);
  const holidays = new Map();
  lookup(data('jeolla/goheung'),holidays);
  assert.equal(holidays.size,5);
  assert.deepEqual(holidays.get('go332000250').sun,['06:30']);
  assert.deepEqual(holidays.get('go332000250').wd,['14:50']);
  assert.equal(holidays.get('go332000250').sat,undefined);
});
