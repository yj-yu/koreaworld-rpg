import assert from 'node:assert/strict';
import { dispatch } from '../public/journey/library-relay/dispatch.js';
import { startRun, handoff, packRun, terminal } from '../public/journey/library-relay/run.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { debrief, revise } from '../public/journey/library-relay/debrief.js';

const rows = [0,100,300].map(x=>({ name:'L'+x, x, z:100 }));
const route = dispatch(rows,rows[0],'collection');
const region = '대전';
let stored;
const journal = createJournal(()=>stored,value=>{stored=value;});
assert.equal(journal.best(region,route.key),null);
assert.equal(debrief(route,packRun(route,startRun())),null);
const slow = [[0,1],[1,0],[2,8],[1,4],[0,2],[2,0],[0,0]];
function finish(log) {
  let state = startRun();
  assert.ok(journal.save(region,route,state));
  for (const [at,take] of log) {
    state = handoff(route,state,route.stops[at],at,take);
    assert.ok(journal.save(region,route,state));
  }
  assert.ok(terminal(route,state));
  return packRun(route,state);
}
const packed = finish(slow);
const report = debrief(route,packed);
assert.equal(report.frames.length,7);
assert.equal(report.minimum,600);
assert.equal(report.empty,500);
assert.equal(report.metres,1200);
assert.equal(report.peak,2);
assert.equal(report.books[3].pickup,2);
assert.equal(report.books[3].arrival,4);
assert.equal(report.books[3].carried,300);
assert.equal(report.books[2].carried,100);
assert.equal(report.frames.reduce((acc,row)=>acc+row.extra,0),report.metres-report.minimum);
assert.equal(report.biggest.extra,Math.max(...report.frames.map(row=>row.extra)));
for (const [i,frame] of report.frames.entries()) {
  const better = revise(route,report,i);
  assert.deepEqual(better.log.slice(0,i),packed.log.slice(0,i));
  assert.ok(terminal(route,better));
  assert.ok(better.metres <= report.metres-frame.extra+1e-6);
}
assert.equal(revise(route,report,-1),null);
assert.equal(revise(route,report,7),null);
assert.deepEqual(journal.best(region,route.key),packed);
const changed = journal.best(region,route.key);
changed.log[0][1] = 10000;
assert.equal(debrief(route,changed),null);
assert.deepEqual(journal.best(region,route.key),packed);
const short = finish([[0,3],[1,4],[2,8],[0,0]]);
assert.equal(debrief(route,short).biggest,null);
finish(slow);
assert.deepEqual(journal.best(region,route.key),short);
assert.equal(journal.best('제주',route.key),null);
console.log('Book traces, detours and replay plans passed');

// A split exchange is invisible in a distance-only comparison. Keep the
// confirmed first pickup and offer a new plan with a combined handoff.
const pair = dispatch(rows,rows[0],'exchange');
const split = debrief(pair,{v:1,key:pair.key,log:[[0,1],[1,0],[1,2],[0,0]]});
assert.equal(split.biggest,null);
assert.deepEqual(split.redundant,{index:1,visits:1});
const combined = revise(pair,split,split.redundant.index);
assert.deepEqual(combined.log,[[0,1],[1,2],[0,0]]);
assert.equal(combined.metres,split.metres);
assert.equal(debrief(pair,packRun(pair,combined)).redundant,null);
