import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { REACH, dispatch, pin, shifts, nearbyStop } from '../public/journey/library-relay/dispatch.js';
import { counter, count, handoff, startRun, packRun, resumeRun, terminal, planner } from '../public/journey/library-relay/run.js';

let sites = 0, runs = 0, handoffs = 0;
function finish(route) {
  let state = startRun();
  const hint = planner(route);
  const goal = hint(state);
  assert.ok(Number.isFinite(goal.metres) && goal.metres > 0);
  for (let i = 0; i < goal.visits; i++) {
    const { at, take } = hint(state).move;
    const position = route.stops[at];
    const before = counter(route, state, at);
    const next = handoff(route, state, position, at, take);
    assert.ok(!next.error);
    assert.equal(next.delivered, state.delivered | before.arrivals);
    assert.equal(next.bag & next.delivered, 0);
    assert.ok(count(next.bag) <= route.capacity);
    const restored = resumeRun(route, JSON.parse(JSON.stringify(packRun(route, next))));
    assert.deepEqual(restored, next);
    state = restored;
    handoffs++;
  }
  assert.ok(terminal(route, state));
  assert.equal(state.bag, 0);
  assert.equal(state.at, 0);
  assert.ok(Math.abs(state.metres - goal.metres) < 1e-6);
  assert.equal(handoff(route, state, route.stops[0], 0, 0).error, 'closed');
  runs++;
}
for (const [region,,url] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(url)), region, {x: 0, z: 0}, s => s);
  const reversed = [...rows].reverse();
  for (const home of rows) {
    sites++;
    const route = dispatch(rows, home, 'festival');
    assert.ok(route, home.name);
    assert.equal(dispatch(reversed, home, 'festival').key, route.key);
    assert.equal(new Set(route.stops.map(pin)).size, 5);
    route.stops.forEach((stop, index) => assert.equal(nearbyStop(route, stop), index));
  }
  for (const mode of Object.keys(shifts)) finish(dispatch(rows, rows[0], mode));
}
const line = [0,100,300,400,500].map((x,i)=>({x,z:0,name:String(i)}));
const route = dispatch(line,line[0],'collection');
const empty = startRun();
const pick = handoff(route,empty,line[0],0,3);
assert.equal(planner(route)(empty).metres,600);
assert.equal(nearbyStop(route,{x:REACH,z:0}),0);
assert.equal(nearbyStop(route,{x:REACH+.01,z:0}),-1);
assert.equal(handoff(route,empty,line[1],0,1).error,'away');
assert.equal(handoff(route,pick,line[0],0,1).error,'unavailable');
assert.equal(handoff(route,pick,line[0],0,0).error,'empty');
assert.equal(handoff(route,pick,line[1],1,4).bag,6);
assert.equal(handoff(route,pick,line[1],1,2**32).error,'selection');
assert.equal(resumeRun(route,packRun(dispatch(line,line[0],'festival'),pick)),null);
for (const log of [null, [[1,1]], [[0,1],[0,1]], [[4,0]], [[0,-1]], [[0,1,2]], Array(10).fill([0,0])])
  assert.equal(resumeRun(route,{v:1,key:route.key,log}),null);
const full = dispatch(line,line[0],'circuit');
const loaded = handoff(full,empty,line[0],0,3);
assert.equal(handoff(full,loaded,line[2],2,8).error,'capacity');
assert.equal(dispatch(line,line[0],'constructor'),null);
assert.equal(dispatch([{...line[0],yearbook:true},line[1]],line[0],'exchange'),null);
console.log({areas:libraryAreas.length,sites,runs,handoffs});
