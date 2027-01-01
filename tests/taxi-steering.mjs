// A taxi is returning to its lane after steering left. A sedan closes from
// ahead. Compare the same pair before the taxi has reversed its lateral
// velocity and after it has done so.
import assert from 'node:assert/strict';
import { createRush } from '../public/traffic-ext/rush.js';
import { mkEdge, sampleEdgeAt } from '../src/traffic/road-graph.js';
import { createObstacleGrid, CELL_SIZE as OB } from '../src/traffic/obstacles.js';
import { laneMin, laneOffset, laneRight } from '../src/traffic/lanes.js';

function bound(lv) {
  const e = mkEdge(0,0,1,3,8,[0,0,400,0]), reverse = mkEdge(1,1,0,3,8,[400,0,0,0]);
  const taxi = { active:true, slot:0, edge:e, len:4.91, wid:1.86, lo:.04, lv, ru:true, sr:true, wild:true,
    motion:[190,8,0,0,190,0,.04,1,0], em:{left:196} };
  const z = laneOffset(reverse,0,1.88,203.3);
  const sedan = { active:true, slot:1, edge:reverse, len:5.035, wid:1.88, lo:z, lv:0,
    motion:[203.3,6,0,0,196.7,0,-z,-1,0] };
  const agents = [taxi,sedan], grid = createObstacleGrid();
  for (const a of agents) grid.add(a.motion[4],0,a.motion[6],0,0,a);
  const R = createRush({ sample:sampleEdgeAt, laneMin, laneRight, obAt:grid.at, OB, st:{}, agents });
  const goal = R.steer(taxi,e,1/30,laneOffset(e,0,taxi.wid,190),false);
  assert.ok(Math.abs(lv)<=R.swing(8) && goal>taxi.lo);
  return R.ahead(taxi,R.top(taxi,e));
}

const reversing = bound(-2.4), steady = bound(0);
console.log({ reversing,steady });
assert.ok(steady>8,'an unobstructed return to the lane can continue');
assert.ok(reversing<=8,'brake while still moving laterally toward the oncoming car');

// The sedan high on its right-hand shoulder is about to return towards
// the centre of the road as the cab straightens up from passing.
function shoulder(x, y = 0, aim = 1.76, lv = 1.8) {
  const sedan = { len:5.035, wid:1.88, lo:2.43, motion:[209,6,0,0,191,0,-2.43,-1,0] };
  const cab = { len:4.91, wid:1.86, lv, ru:true, motion:[x,8,0,0,x,y,.305,1,0] };
  return createRush({}).hold(sedan,aim,[cab]);
}
assert.equal(shoulder(187),2.43,'tail still beside the sedan');
assert.equal(shoulder(187,0,2.7),2.7,'may always steer away');
assert.equal(shoulder(187,0,1.76,0),1.76,'no sideways sweep');
assert.equal(shoulder(197),1.76,'cab fully passed');
assert.equal(shoulder(187,5),1.76,'different levels');
