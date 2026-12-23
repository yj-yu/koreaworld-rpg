import assert from 'node:assert/strict';
import fs from 'node:fs';
import { recorder, saveReplay, loadReplay, poseAt } from '../public/racing/replay.js';

const { circuits } = JSON.parse(fs.readFileSync('public/data/racing-circuits.json','utf8'));
const entries = new Map();
const storage = { getItem: k => entries.get(k), setItem: (k,v) => entries.set(k,v) };
const car = { pos: { x:0, y:1.238, z:0 }, yaw:0, pitch:.04, roll:-.13, speed:-3.141 };
const times = new Map();
for (const c of circuits) {
  const r = recorder();
  let elapsed = 0;
  const { grid } = c;
  car.pos.x = grid.x;
  car.pos.z = grid.z;
  car.yaw = grid.yaw;
  r.sample(0,car);
  for (const cp of c.checkpoints.slice(1)) {
    const {x,z} = car.pos;
    for (let i=1; i<=401; i++) {
      const k = i/401;
      elapsed += i%2 ? .016 : .021;
      car.pos.x = x+(cp.x-x)*k;
      car.pos.z = z+(cp.z-z)*k;
      car.yaw = cp.yaw;
      r.sample(elapsed,car,i === 401);
    }
  }
  const run = r.finish(), pb = run.duration/1000;
  assert.equal(run.splits.length,c.checkpoints.length-1);
  assert.equal(run.duration,Math.round(elapsed*1000));
  assert.ok(run.frames.length < elapsed*11);
  assert.ok(saveReplay(c,run,storage));
  times.set(c,pb);
  const copy = loadReplay(c,pb,storage);
  assert.deepEqual(copy.splits,run.splits);
  const start = poseAt(copy,-1000);
  assert.ok(Math.abs(start.x-grid.x) < .006);
  for (const [i,t] of copy.splits.entries()) {
    const f = poseAt(copy,t), cp = c.checkpoints[i+1];
    assert.ok(Math.hypot(f.x-cp.x,f.z-cp.z) < .008);
    assert.equal(f.pitch,.04);
    assert.equal(f.roll,-.13);
    assert.equal(f.speed,-3.14);
  }
  assert.deepEqual(poseAt(copy,copy.duration+500),poseAt(copy,copy.duration));
  assert.equal(loadReplay(c,pb+.01,storage),null);
  assert.equal(loadReplay({...c,vehicle:'other'},pb,storage),null);
  assert.equal(loadReplay({...c,grid:{...grid,x:grid.x+1}},pb,storage),null);
}
for (const [c,pb] of times) assert.ok(loadReplay(c,pb,storage));

// Interpolate through the short arc, including on a backwards seek.
const turn = recorder();
car.yaw = Math.PI-.2;
turn.sample(0,car);
car.yaw = -Math.PI+.2;
turn.sample(.1,car,true);
assert.ok(Math.abs(poseAt(turn.finish(),50).yaw-Math.PI) < 1e-8);
const buffer = {};
assert.equal(poseAt(turn.finish(),0,buffer), buffer);
assert.equal(buffer.yaw,Math.PI-.2);

// Partial writes, broken primary, corrupt backup, disabled storage and invalid clocks.
const [c,pb] = times.entries().next().value;
const [primary,backup] = entries.keys();
const payload = entries.get(primary);
assert.ok(payload.length < 30000);
entries.set(primary,payload.slice(0,-5));
assert.ok(loadReplay(c,pb,storage));
assert.equal(entries.get(primary),payload);
entries.set(primary,'{');
entries.set(backup,payload.slice(0,100)+'A'+payload.slice(101).replace(/.$/,'x'));
assert.equal(loadReplay(c,pb,storage),null);
assert.ok(loadReplay(circuits[1],times.get(circuits[1]),storage));
const denied = { getItem(){ throw Error('blocked'); }, setItem(){ throw Error('full'); } };
assert.equal(loadReplay(c,pb,denied),null);
assert.equal(saveReplay(c,turn.finish(),denied),false);
assert.equal(saveReplay(c,null,storage),false);
for (const invalid of [NaN,Infinity,-1,601]) {
  const r = recorder();
  r.sample(0,car);
  r.sample(invalid,car,true);
  assert.equal(r.finish(),null);
}
const aborted = recorder();
aborted.sample(0,car);
aborted.sample(.1,car);
assert.equal(aborted.finish(),null);
console.log('Racing replay: all circuits, splits, pose interpolation, storage limits and recovery passed');
