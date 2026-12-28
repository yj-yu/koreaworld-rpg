import assert from 'node:assert/strict';
import {createPlatformPeople, CAP_PHONE} from '../public/props-ext/platform-people/index.js';
import {readFileSync} from 'node:fs';
import {runsOn} from '../public/props-ext/timetable/calendar.js';
import {delayOf} from '../public/props-ext/timetable/delay.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json',import.meta.url), 'utf8'));
const index = read('data/regional-trains'), calls = index.stations.map(() => new Map());
for (const key of index.tiles) {
  for (const p of read('korea/tt_' + key).p) {
    const train = p[1], row = index.trains[train];
    if (!runsOn(row[2], 3)) continue;
    for (let i = 4; i < p.length; i += 3) {
      const station = p[i];
      if (row[7] === station) continue;
      const t = p[i + 1] + p[i + 2], late = delayOf(row, 20100);
      calls[station].set(train, {train, t, late});
    }
  }
}
const samples = calls.map((entries,i) => ({i, rows:[...entries.values()]})).filter(s => s.rows.length);

// Controlled 180 m island platform and one adjacent track at the actual
// station coordinates. Use that station's published Wednesday calls for
// the demand clock without requiring a particular road or terrain build.
function setup(create, sample) {
  const {i, rows} = sample, [,x,z] = index.stations[i];
  const outline = [-90,-4,90,-4,90,4,-90,4].map((a,k) => Math.round((a + (k % 2 ? z : x)) * 10));
  const platform = [x,z,1,0,180,2,outline];
  const run = {calls:[{station:i,x,z,gap:2,s:110}],pts:[[x-110,z+6],[x+110,z+6]],D:[0,220],L:220};
  const dep = Math.max(...rows.map(a => a.t + a.late));
  const service = {
    store:{index}, min:dep - 2, clock:{fast:false},
    list:rows.map(a => ({...a,r:run})),
    calls:new Map(rows.map(a => [a.train,new Map([[i,{}]])]))
  };
  const stage = {free:true,show(){},clear(){}};
  const crowd = create({service,stage,rest:()=>false,phone:()=>true});
  const plats = [platform], runs = [run], trains = [];
  const tick = dt => crowd.update(dt,x,z,plats,runs,trains);
  tick(.05);
  return {service,stage,crowd,dep,tick,plats,runs,trains};
}
let waiting = 0, occupied = 0, example;
for (const sample of samples) {
  const {crowd, service, dep, tick} = setup(createPlatformPeople, sample);
  if (crowd.stats.waiting) {
    example ??= sample;
    waiting += crowd.stats.waiting;
    occupied++;
    assert.ok(crowd.people.length <= CAP_PHONE);
    // Keep the allowance for a train running behind its estimated delay.
    service.min = dep + 7;
    tick(1);
    assert.ok(crowd.stats.waiting > 0);
  }
  service.min = dep + 9;
  tick(1);
  assert.ok(crowd.people.every(w => w.state === 'out'));
  assert.equal(crowd.stats.waiting, 0);
  for (let j = 0; j < 360; j++) tick(.5);
  assert.equal(crowd.people.length, 0, index.stations[sample.i][0]);
  service.list = [];
  tick(.1);
  assert.equal(crowd.berths.length, 0);
  crowd.dispose();
}
assert.ok(occupied > 150 && waiting >= occupied);

{
  const {crowd, service, dep, tick, plats, trains, runs, stage} = setup(createPlatformPeople, example);
  const old = plats[0];
  const ids = crowd.people.map(w => w.id);
  // Same plan key, different elevation. No stale platform or respawning.
  plats[0] = [...old];
  plats[0][5] = 11;
  tick(1);
  assert.deepEqual(crowd.people.map(w => w.id), ids);
  for (const w of crowd.people) {
    assert.ok(w.p === plats[0]);
    assert.equal(w.y, 11);
  }

  // A train may still be at the stop past the demand window.
  service.min = dep + 9;
  trains.push({r:runs[0],dwell:20});
  tick(1);
  assert.ok(crowd.stats.waiting);
  trains.length = 0;
  tick(1);
  assert.ok(crowd.people.some(w => w.state === 'out'));
  stage.free = false;
  tick(.05);
  assert.equal(crowd.people.length, 0);
  assert.equal(crowd.berths.length, 0);
  stage.free = true;
  service.min = dep - 2;
  tick(.05);
  assert.ok(crowd.stats.waiting);
  crowd.dispose();
  assert.equal(crowd.stats.waiting, 0);
}
console.log('[PASS] Final train and stop cleanup', {stations:samples.length, occupied, waiting});
