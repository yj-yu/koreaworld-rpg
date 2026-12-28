import assert from 'node:assert/strict';
import {compareSnapshots,snapshot,validateSnapshot} from '../scripts/regional-pass/checkpoint-diff.mjs';
import {sourceRoutes} from '../scripts/regional-pass/atlas-build.mjs';

const routes = sourceRoutes();
const released = routes.filter(r=>!/^(?:transit-extra-|heritage-|port-extra-|cargo-extra-)/.test(r.id));
const prior = snapshot(released);
const current = snapshot(routes);
const initial = compareSnapshots(prior,current);
assert.equal(initial.previous,49);
assert.equal(initial.unchanged,49);
assert.equal(initial.added.length,routes.length-49);
assert.equal(initial.affectedSavePositions,0);
assert.equal(initial.retired.length,0);
assert.deepEqual(snapshot([...routes].reverse()),current);

// Reordering files in a release has no effect. Reordering the checkpoints
// inside a route moves the player's active objective.
const record = current.rows.find(row=>row.category==='bus');
const market = current.rows.find(row=>row.category==='delivery');
function edit(original,mutate) {
  const before = {version:1,rows:[original]};
  const after = structuredClone(before);
  mutate(after.rows[0].stops);
  const diff = compareSnapshots(before,after);
  assert.equal(diff.unchanged,0);
  assert.equal(diff.changed.length,1);
  return diff.changed[0];
}

const removed = compareSnapshots(current,prior);
assert.equal(removed.retired.length,routes.length-49);
assert.equal(removed.affectedSavePositions,removed.retired.reduce((sum,r)=>sum+r.checkpoints,0));

const swapped = edit(record,stops=>{
  [stops[1],stops[0]] = [stops[0],stops[1]];
});
assert.deepEqual(swapped.problems,[
  {index:0,kind:'reordered',newIndex:1},
  {index:1,kind:'reordered',newIndex:0}
]);

const shorter = edit(record,stops=>stops.pop());
assert.deepEqual(shorter.problems,[
  {index:record.stops.length-1,kind:'save-out-of-range',newIndex:null}
]);
const appended = edit(record,stops=>{
  const [ko,en,lat,lon] = stops.at(-1);
  stops.push([ko,en,lat+.01,lon]);
});
assert.deepEqual(appended.problems,[]);
assert.deepEqual(appended.edits,[{index:record.stops.length,kind:'extended',additional:1}]);

const spelling = edit(record,stops=>{stops[0][1]+=' Station';});
assert.equal(spelling.problems.length,0);
assert.equal(spelling.edits[0].kind,'renamed');

const adjustment = edit(record,stops=>{stops[0][2]+=.0001;});
assert.equal(adjustment.problems.length,0);
assert.equal(adjustment.edits[0].kind,'coordinate');
assert.ok(adjustment.edits[0].metres>11 && adjustment.edits[0].metres<12);

const displacement = edit(record,stops=>{stops[0][2]+=.1;});
assert.equal(displacement.problems[0].kind,'relocated');
assert.ok(displacement.problems[0].metres>10000);

const marketDay = edit(market,stops=>{stops[1][4] = stops[1][4]%5+1;});
assert.equal(marketDay.problems.length,0);
assert.equal(marketDay.edits[0].kind,'market-day');
assert.equal(marketDay.edits[0].index,1);

for (const invalid of [null,{},[],{version:2,rows:[record]},{version:1,rows:[]}]) {
  assert.throws(()=>validateSnapshot(invalid));
}
function rejects(row) {
  assert.throws(()=>validateSnapshot({version:1,rows:[row]}));
}
rejects({...record,category:'delivery'});
rejects({...record,id:'unknown-id'});
rejects({...record,stops:[]});
rejects({...market,stops:record.stops});
rejects({...record,stops:market.stops});
rejects({...market,stops:market.stops.map(s=>[...s.slice(0,4),0])});
rejects({...record,stops:record.stops.map(s=>[s[0],s[1],0,s[3]])});
rejects({...record,stops:record.stops.map(s=>[s[0],s[1],s[2],NaN])});
assert.throws(()=>validateSnapshot({version:1,rows:[record,record]}),/Repeated/);
console.log('Checkpoint migration report distinguishes name changes from displaced objectives');
