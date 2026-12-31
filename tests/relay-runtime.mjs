import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { createPass } from '../public/journey/regional-pass/progress.js';
import { restore } from '../public/journey/regional-pass/catalog.js';
import { connect } from '../public/journey/regional-pass/index.js';
import { loadRegion, savedRoute, validate } from '../public/journey/regional-pass/relay/packs.js';
import { serviceRecord } from '../public/journey/regional-pass/relay/dispatch.js';

const toXZ = (lat,lon)=>[(lon-127)*88237,(37.5-lat)*110950];
const old = {label:'home'};
let routes = 0, stops = 0;
for (const region of REGIONS) {
  const rows = await loadRegion(region);
  const saved = {passStamps:['cargo-existing']};
  const map = {dest:old};
  let writes = 0;
  const context = {map:()=>map,english:()=>false,save(){writes++;},toXZ,saved};
  const pass = createPass(context);
  const checkpoints = [];
  for (const route of rows) {
    assert.ok(pass.start('relay',route));
    assert.deepEqual(saved.passTrip,{category:'relay',id:route.id,index:0});
    for (const [i,stop] of route.stops.entries()) {
      assert.equal(pass.active.index,i);
      assert.equal(map.dest.label,stop[0]);
      const [x,z] = toXZ(stop[2],stop[3]);
      assert.equal(pass.step(x+121,z),false);
      assert.ok(pass.step(x,z));
      stops++;
    }
    assert.equal(pass.active,null);
    assert.equal(map.dest,old);
    assert.equal(saved.passTrip,undefined);
    assert.ok(saved.passMail.includes(route.id));
    assert.ok(!pass.done.has(route.id));
    checkpoints.push(route.id);
    routes++;
  }
  assert.deepEqual(saved.passMail,checkpoints);
  assert.deepEqual(saved.passStamps,['cargo-existing']);
  const record = serviceRecord(rows,new Set(checkpoints));
  assert.equal(record.total,record.completed);
  assert.equal(record.districts,region.districts.length);
  assert.ok(writes>=rows.length*3);

  for (const district of region.districts) {
    const row = rows.find(r=>r.district===district.id);
    const trip = {category:'relay',id:row.id,index:row.stops.length-1};
    saved.passTrip = structuredClone(trip);
    const priorWrites = writes;
    const resumed = createPass(context);
    assert.ok(await restore(resumed,saved.passTrip,new Map()));
    assert.deepEqual(saved.passTrip,trip);
    assert.equal(writes,priorWrites);
    assert.equal(map.dest,old,'keep existing player waypoint during restore');
    resumed.point(true);
    const [ko,,lat,lon] = row.stops.at(-1);
    assert.equal(map.dest.label,ko);
    assert.ok(resumed.step(...toXZ(lat,lon)));
    assert.deepEqual(saved.passMail,checkpoints,'replays do not grant extra stamps');
  }
}
const sample = REGIONS[0];
const rows = await loadRegion(sample);
// A second import can replace the whole trip or update the same object
// while a province is loading. Neither may be overwritten by an older run.
for (const region of REGIONS) {
  const [route] = await loadRegion(region);
  for (const reuse of [false,true]) {
    const saved = {passTrip:{category:'relay',id:route.id,index:0}};
    const map = {dest:old};
    let writes = 0;
    const pending = connect({saved,map:()=>map,toXZ,save:()=>writes++,english:()=>false});
    if (reuse) saved.passTrip.index = 1;
    else saved.passTrip = {category:'tourism',id:'tourism-buyeo',index:0};
    const imported = saved.passTrip;
    const pass = await pending;
    assert.equal(pass.active,null,region.id);
    assert.equal(saved.passTrip,imported);
    assert.equal(writes,0);
    assert.equal(map.dest,old);
    pass.dispose();
  }
}
// Simulate a late response even when the reader ignores cancellation.
for (const cancel of [false,true]) {
  const trip = {category:'relay',id:rows[0].id,index:0};
  const controller = new AbortController();
  const original = fs.readFile;
  let current = true, writes = 0, received;
  const pass = {start:()=>++writes,stop:()=>++writes};
  try {
    fs.readFile = async (url,options) => {
      received = options.signal;
      const text = await original(url,'utf8');
      if (cancel) controller.abort();
      else current = false;
      return text;
    };
    const state = {signal:controller.signal,valid:()=>current};
    assert.equal(await restore(pass,trip,new Map(),undefined,state),false);
    // checkpoint owns a child signal so a timeout cannot abort the parent.
    assert.ok(received instanceof AbortSignal);
    assert.notEqual(received,controller.signal);
    assert.equal(received.aborted,cancel);
    assert.equal(controller.signal.aborted,cancel);
    assert.equal(writes,0);
  } finally {
    fs.readFile = original;
  }
}
// A lost delivery stop is still valid JSON with the right route count.
// It must not retire a checkpoint or turn the second stop into the finish.
{
  const original = fs.readFile;
  const partial = structuredClone(rows);
  partial[0].stops.pop();
  const trip = {category:'relay',id:rows[0].id,index:2};
  const writes = [];
  const pass = {
    start:(category,route,index)=>writes.push([category,route.stops[index]]),
    stop:()=>writes.push('stop')
  };
  try {
    fs.readFile = async () => JSON.stringify(partial);
    assert.equal(await restore(pass,trip,new Map()),false);
    assert.deepEqual(writes,[]);
  } finally {
    fs.readFile = original;
  }
  assert.equal(await restore(pass,trip,new Map()),true);
  assert.deepEqual(writes,[['relay',rows[0].stops[2]]]);
}
const corrupt = structuredClone(rows);
corrupt[0].stops[0][2] = Number.NaN;
assert.equal(validate(sample,corrupt),false);
assert.equal(validate(sample,rows.slice(1)),false);
const dupe = structuredClone(rows);
dupe[1] = dupe[0];
assert.equal(validate(sample,dupe),false);
const unexpected = {read:()=>assert.fail('unexpected network request')};
for (const input of [undefined,{},'','../routes','rel-../../dir-123','rel-unlisted-123']) {
  assert.equal(await savedRoute(input,unexpected),undefined);
}
await assert.rejects(loadRegion({id:'constructor'},unexpected),/Unknown/);
const controller = new AbortController();
controller.abort();
await assert.rejects(loadRegion(sample,{...unexpected,signal:controller.signal}),{name:'AbortError'});
const late = new AbortController();
await assert.rejects(loadRegion(sample,{signal:late.signal,read:async()=>{
  late.abort();
  return rows;
}}),{name:'AbortError'});
console.log('Village deliveries',routes,'routes',stops,'verified stops with checkpoint, replay, map and cancellation tests');
