import assert from 'node:assert/strict';
import test from 'node:test';
import { preparePack } from '../public/phone/transit/catalog.js';

const stop = (id, extra = {}) => ({ id, name: '동일 정류장', lat: 36.9, lon: 126.65, ...extra });
const project = () => [100, 200];
const pack = stops => ({ id:'kr-sample', stops, routes:[{ id:'line', name:'523', kind:'bus', stops:[0,1] }] });

test('JSON preparation keeps platform identity, optional fields and projected shelter bounds', () => {
  const raw = JSON.parse(JSON.stringify(pack([
    stop('A'), stop('B', { shelter:[144,200] }), stop('C', { shelter:[145,200] }),
    stop('D', { shelter:null }), stop('E', { source:'municipal', zone:0 }),
    stop('F', { shelter:[101,201], platform:'west', index:12, x:-1 }),
    { name:'기점', lat:36.9, lon:126.65, district:'당진시' }
  ])));
  const snapshot = JSON.stringify(raw);
  const result = preparePack(raw, raw.id, project, true);
  assert.deepEqual(result, preparePack(raw, raw.id, project));
  assert.equal(JSON.stringify(raw), snapshot);
  assert.notEqual(result.stops, raw.stops);
  for (const [i, item] of raw.stops.entries()) {
    assert.notEqual(result.stops[i], item);
    const [x,z] = i === 1 || i === 5 ? item.shelter : project();
    assert.deepEqual(result.stops[i], { ...item, x, z, index:i });
  }
});

test('ordinary callers keep own enumerable extensions and iterable projections', () => {
  const key = Symbol('platform');
  const raw = pack([stop('A', { [key]:'west' }), stop('B')]);
  const result = preparePack(raw, raw.id, function* () { yield 13; yield 21; });
  assert.equal(result.stops[0][key], 'west');
  assert.deepEqual(result.stops.map(s=>[s.x,s.z]), [[13,21],[13,21]]);
  assert.throws(() => preparePack(raw, raw.id, () => ({ 0:13, 1:21 })), TypeError);
});

test('the JSON path does not bypass platform and sequence checks', () => {
  const raw = pack([stop('A'),stop('B')]);
  assert.throws(() => preparePack(raw, 'other', project, true), /Invalid area/);
  assert.throws(() => preparePack(pack([stop('A',{lat:40}),stop('B')]),raw.id,project,true), /Invalid platform/);
  assert.throws(() => preparePack({ ...raw, routes:[{ stops:[0,2] }] },raw.id,project,true), /Invalid sequence/);
});
