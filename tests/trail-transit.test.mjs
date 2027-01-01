import { readConnections, readStage } from '../public/journey/trail-transit/reader.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calls, recordCall } from '../scripts/trail-transit/calls.mjs';
import { selectRides, choices } from '../scripts/trail-transit/selection.mjs';
import { packs, servedKeys } from '../public/journey/trail-transit/packs.js';
import { EST } from '../public/traffic-ext/bus-net.js';

const stops = ['a','b','c'].map((name,i) => ({ name,i,x:i*100,z:0 }));
const route = { no:'12', stops, wd:[520,800], sat:[500,600,0], sun:[400] };
const site = side => ({ type:'trail', side, row:{key:'test'} });
const hit = side => stop => [{ point:site(side),gap:stop.i*10 }];
const yes = () => true;

test('alight at a start and board at a finish, never beyond a terminal', () => {
  const out = [...calls(route,hit(0),yes)];
  assert.deepEqual(out.map(c=>[c.stop.name,c.adjacent.name,c.days]),[['b','a',5],['c','b',5]]);
  const home = [...calls(route,hit(1),yes)];
  assert.deepEqual(home.map(c=>[c.stop.name,c.adjacent.name]),[['a','b'],['b','c']]);
  assert.equal([...calls(route,hit(0),()=>false)].length,0);
});

test('unverified sequence or missing service does not create a call', () => {
  for (const patch of [{est:EST.stops},{stops:[stops[0],stops[2]]},{wd:[],sat:[],sun:[]}]) {
    assert.deepEqual([...calls({...route,...patch},hit(0),yes)],[]);
  }
});

test('an alternate timetable does not migrate to the closest stop', () => {
  const map = new Map();
  const first = [...calls(route,hit(1),yes)][0];
  recordCall(map,{...first,gap:50});
  recordCall(map,{...first,gap:70,days:2});
  recordCall(map,first);
  assert.deepEqual([...map.get('test').values()].map(c=>[c.gap,c.days]),[[0,5],[70,2]]);
});

test('prefer a shared hub only when both rides run that day', () => {
  const ride = (id,days,back,cost) => ({terminal:{id},days,back,cost,route});
  const a = ride(1,7,false,10), b = ride(2,3,false,30), c = ride(2,5,true,11);
  assert.deepEqual(selectRides([a,b,c],1),[b,c]);
  assert.deepEqual(selectRides([a,b,c],2),[a,undefined]);
  assert.deepEqual(selectRides([a,b,c],4),[a,c]);
  const fallback = [...calls({...route,no:'33'},hit(0),yes)][0];
  assert.deepEqual([...choices([a,b,c],[fallback,{...fallback,route}])],[[b,1],[fallback,5],[c,5],[a,6]]);
});

test('published choices belong to one current survey and stay within the per-day budget', () => {
  const rows = JSON.parse(readFileSync(new URL('../public/data/trails/catalog.json',import.meta.url))).rows;
  const seen = new Set();
  for (const [group,url] of Object.entries(packs)) {
    const buf = readFileSync(url);
    assert.ok(buf.length<=32768);
    const { stages,version } = JSON.parse(buf);
    assert.equal(version,1);
    for (const [key,[revision,links]] of Object.entries(stages)) {
      const row = rows.find(r=>r.key===key);
      assert.equal(revision,row.revision);
      assert.equal(Math.floor(row.pack/8),Number(group));
      assert.ok(!seen.has(key));
      seen.add(key);
      for (const [side,mask,no,est] of links) {
        assert.ok([0,1].includes(side) && mask>=1 && mask<=7 && no && !(est&EST.stops));
      }
      for (const day of [1,2,4]) for (const side of [0,1]) {
        const options = links.filter(r=>r[0]===side && (r[1]&day));
        assert.ok(options.length<=3);
        assert.equal(new Set(options.map(r=>r[2])).size,options.length);
        assert.ok(options.filter(r=>r.length===12).length<=1);
      }
    }
  }
  assert.ok(seen.size>=79);
  assert.deepEqual(seen,servedKeys);
});

test('reader validates geometry, versioned stage identity and estimate flags', () => {
  const data = JSON.parse(readFileSync(packs[0]));
  const key = '3793206-1-1';
  const row = {key,revision:data.stages[key][0]};
  const [ride] = readStage(data,row);
  assert.equal(ride[2],'600');
  assert.equal(ride[10],'서귀포시외버스터미널');
  assert.throws(()=>readStage(data,{...row,revision:'older'}));
  assert.throws(()=>readStage({...data,version:2},row));
  for (const [index,value] of [[1,0],[3,1],[4,['stop',0,99999999]],[7,101],[8,501]]) {
    const copy = structuredClone(data);
    copy.stages[key][1][0][index] = value;
    assert.throws(()=>readStage(copy,row));
  }
});

test('Seogwipo connections on WebViews without AbortSignal.throwIfAborted', async t => {
  const source = readFileSync(packs[0]);
  const key = '3793206-1-1';
  const [revision, links] = JSON.parse(source).stages[key];
  const row = { key, revision, pack:0 };
  const control = new AbortController();
  const { signal } = control;
  Object.defineProperty(signal, 'throwIfAborted', { value:undefined });
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(source));
  assert.deepEqual(await readConnections(row, signal), links);
  const reason = new Error('Left trail');
  mock.mock.mockImplementation(async () => {
    control.abort(reason);
    return new Response(source);
  });
  await assert.rejects(readConnections(row, signal), error => error === reason);
  await assert.rejects(readConnections(row, signal), error => error === reason);
  assert.equal(mock.mock.callCount(), 2);
});

test('no spillover request for an absent trail and no oversized or stale response', async t => {
  const signal = new AbortController().signal;
  const data = JSON.parse(readFileSync(packs[0]));
  const key = '3793206-1-1';
  const row = {key,revision:data.stages[key][0],pack:0};
  const mock = t.mock.method(globalThis,'fetch',async()=>new Response(' '.repeat(32769)));
  assert.deepEqual(await readConnections({...row,key:'1-1-1'},signal),[]);
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(readConnections(row,signal),/Oversized/);
  const control = new AbortController();
  mock.mock.mockImplementation(async()=>{
    control.abort();
    return new Response(JSON.stringify(data));
  });
  await assert.rejects(readConnections(row,control.signal),{name:'AbortError'});
});
