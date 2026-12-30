import assert from 'node:assert/strict';
import { createPass } from '../public/journey/regional-pass/progress.js';
import { setPin, releasePin } from '../public/journey/map-pins.js';

const route = { id:'trip', stops:[['A','A',1000,2000],['B','B',3000,4000]] };
const manual = {label:'previous'};
function game(initial) {
  const ctx = {
    world:initial, saved:{}, writes:0, reads:0, projections:0, labels:0,
    map:()=>{ ctx.reads++; return ctx.world; },
    save:()=>ctx.writes++,
    toXZ:(x,z)=>{ ctx.projections++; return [x,z]; },
    english:()=>{ ctx.labels++; return true; }
  };
  const pass = createPass(ctx);
  assert.ok(pass.start('bus',route,0,true));
  return {ctx,pass};
}

// An import can restore the pass before the map is ready, or behind a
// phone goal. Wait for a free destination without moving the checkpoint.
for (const initial of [null,{dest:manual}]) {
  const {ctx,pass} = game(initial);
  const checkpoint = ctx.saved.passTrip;
  assert.equal(pass.step(0,0),false);
  if (initial) assert.equal(initial.dest,manual);
  ctx.world ??= {};
  ctx.world.dest = null;
  pass.step(0,0);
  assert.deepEqual(ctx.world.dest,{x:1000,z:2000,label:'A'});
  const first = ctx.world.dest, {labels,reads} = ctx;
  for (let i=0;i<1000;i++) pass.step(i,0);
  assert.equal(ctx.reads-reads,1000);
  assert.equal(ctx.world.dest,first);
  assert.equal(ctx.labels,labels);
  assert.equal(ctx.projections,1);
  assert.equal(ctx.writes,0);
  assert.equal(ctx.saved.passTrip,checkpoint);
  // A deliberate dismissal after taking ownership must stick.
  ctx.world.dest = null;
  pass.step(0,0);
  assert.equal(ctx.world.dest,null);
  pass.stop({dispose:true});
  const before = ctx.reads;
  pass.step(0,0);
  assert.equal(ctx.reads,before);
  assert.equal(ctx.writes,0);
}

{
  const {ctx,pass} = game({dest:null});
  const original = ctx.world;
  pass.detour(5000,6000,'detour');
  ctx.world = {...original};
  pass.step(0,0);
  assert.equal(original.dest,null);
  assert.equal(ctx.world.dest.label,'detour');
  assert.equal(ctx.writes,0);
  ctx.world = null;
  assert.ok(pass.step(1000,2000));
  ctx.world = {dest:null};
  pass.step(0,0);
  assert.equal(ctx.world.dest.label,'B');
  assert.equal(ctx.writes,1);
  assert.ok(pass.step(3000,4000));
  assert.equal(ctx.world.dest,null);
  assert.deepEqual(ctx.saved.passStamps,['trip']);
}

for (const dispose of [true,false]) {
  for (const replace of [true,false]) {
    const {ctx,pass} = game({dest:null});
    const original = ctx.world;
    ctx.world = {...original};
    if (replace) ctx.world.dest = manual;
    pass.stop({dispose});
    assert.equal(original.dest,null);
    assert.equal(ctx.world.dest,replace ? manual : null);
    assert.equal(ctx.writes,dispose ? 0 : 1);
  }
}

{
  const {ctx,pass} = game({dest:null});
  const covering = setPin(ctx.world,null,{label:'another activity'});
  pass.step(0,0);
  assert.equal(ctx.world.dest,covering.marker);
  pass.step(1000,2000);
  assert.equal(ctx.world.dest,covering.marker);
  releasePin(covering);
  assert.equal(ctx.world.dest.label,'B');
  const original = ctx.world;
  ctx.world = {dest:manual};
  pass.step(0,0);
  assert.equal(original.dest,null);
  assert.equal(ctx.world.dest,manual);
  pass.stop();
  assert.equal(ctx.world.dest,manual);
}
// A callback from before save import must not replace a newly chosen goal.
{
  const {ctx,pass} = game({dest:null});
  pass.stop({dispose:true});
  ctx.world = {dest:manual};
  const reads = ctx.reads;
  assert.equal(pass.detour(35,127,'old stop'),false);
  assert.equal(ctx.world.dest,manual);
  assert.equal(ctx.reads,reads);
}
console.log('Regional journey pins survive a late or replaced map');
