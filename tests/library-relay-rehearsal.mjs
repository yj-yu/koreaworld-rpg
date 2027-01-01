import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { shifts, dispatch } from '../public/journey/library-relay/dispatch.js';
import { handoff, resumeRun, startRun, terminal } from '../public/journey/library-relay/run.js';
import { rehearse } from '../public/journey/library-relay/rehearsal.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { project } from '../public/journey/library-relay/sketch.js';

function checkMap(rows) {
  const { pins,labels } = project(rows);
  for (const [i,pin] of pins.entries()) {
    assert.ok(pin.x >= 20 && pin.x <= 280 && pin.y >= 20 && pin.y <= 156);
    for (const [j,label] of labels.entries()) {
      assert.ok(label.x >= 14 && label.x <= 286 && label.y >= 14 && label.y <= 162);
      if (i !== j) {
        assert.ok(Math.hypot(label.x-pin.x,label.y-pin.y)>=18);
        assert.ok(Math.hypot(label.x-labels[i].x,label.y-labels[i].y)>=31);
      }
    }
  }
}
for (const axis of ['x','z'])
  checkMap([0,80,160,240,90000].map(n=>({x:0,z:0,[axis]:n})));

function checkRoute(region,route) {
  const origin = startRun();
  const lab = rehearse(route,origin);
  assert.equal(lab.restore({v:1,key:route.key,log:[[null,2]]}),false);
  assert.equal(lab.plan(),null);
  assert.equal(lab.move(1,2),false);
  assert.equal(lab.fill('unknown'),false);
  assert.deepEqual(lab.options().map(r=>r.at),[0]);
  assert.ok(lab.fill('distance'));
  const first = lab.plan();
  const best = lab.summary();
  assert.equal(best.complete,true);
  assert.ok(Math.abs(best.state.metres-best.minimum)<1e-6);
  assert.ok(lab.rewind(0));
  assert.equal(lab.rewind(-1),false);
  assert.ok(lab.fill('visits'));
  const quick = lab.summary();
  assert.equal(quick.state.log.length,quick.fewestVisits);
  assert.ok(quick.state.metres >= best.minimum - 1e-6);
  assert.ok(lab.restore(first));
  assert.deepEqual(lab.summary(),best);
  assert.ok(lab.rewind(0));
  for (let i=0;i<route.orders.length*2+1 && !lab.plan();i++) {
    const options = lab.options();
    const stop = options.at(-1);
    const leg = stop.legs.at(-1);
    assert.ok(lab.move(stop.at,leg.take));
    assert.ok(Math.abs(lab.summary().projected-leg.projected)<1e-6);
  }
  const timeline = lab.timeline();
  const actual = lab.summary().state;
  assert.ok(terminal(route,actual));
  const regret = timeline.reduce((sum,row)=>sum+row.extra,0);
  assert.ok(Math.abs(actual.metres-best.minimum-regret)<1e-6);
  const booked = lab.plan();
  const expected = resumeRun(route,booked);
  assert.deepEqual(origin,startRun());
  assert.deepEqual(expected,actual);
  let slot;
  const open = () => createJournal(()=>slot,data=>{slot=data;});
  const fresh = open();
  assert.equal(fresh.guide(region,route,actual,booked),false);
  assert.ok(fresh.guide(region,route,origin,booked));
  assert.equal(fresh.records().length,0);
  assert.deepEqual(fresh.resume(route),origin);
  booked.log[0][1] = -1;
  assert.deepEqual(open().plan(route),actual);
  let live = origin;
  for (const [at,take] of actual.log) {
    const journal = open();
    const restored = journal.plan(route);
    assert.deepEqual(restored,actual);
    const midway = rehearse(route,live,slot.active.plan);
    assert.deepEqual(midway.summary().state,actual);
    assert.ok(midway.rewind(0));
    assert.deepEqual(midway.summary().state,live);
    assert.equal(midway.rewind(-1),false);
    live = handoff(route,live,route.stops[at],at,take);
    assert.ok(journal.save(region,route,live));
  }
  assert.equal(open().plan(route),null);
  assert.equal(open().records().length,1);
  assert.equal(open().records()[0].metres,actual.metres);
}

let cases = 0;
for (const [region,,url] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(url)),region,{x:0,z:0},s=>s);
  for (const home of rows) checkMap(dispatch(rows,home,'festival').stops);
  for (const mode of Object.keys(shifts)) {
    checkRoute(region,dispatch(rows,rows[0],mode));
    cases++;
  }
}

const rows = [0,100,200].map(x=>({x,z:0,name:String(x)}));
const route = dispatch(rows,rows[0],'collection');
const lab = rehearse(route,startRun());
lab.move(0,3);
lab.fill('distance');
let slot;
const open = ()=>createJournal(()=>slot,data=>{slot=data;});
const j = open();
assert.ok(j.guide('대전',route,startRun(),lab.plan()));
const stale = open();
assert.ok(j.unguided());
assert.equal(stale.unguided(),false);
assert.ok(j.guide('대전',route,startRun(),lab.plan()));
const one = handoff(route,startRun(),rows[0],0,1);
assert.ok(j.save('대전',route,one));
assert.equal(j.plan(route),null);
assert.equal(j.guide('대전',route,one,lab.plan()),false);
assert.equal(j.guide('대전',route,startRun(),lab.plan()),false);
slot.active.plan = lab.plan();
assert.equal(open().plan(route),null);
assert.deepEqual(open().resume(route),one);
assert.equal(open().records().length,0);
console.log('Practice, live guidance and map layouts passed',cases);
