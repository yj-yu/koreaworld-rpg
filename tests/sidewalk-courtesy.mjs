import assert from 'node:assert/strict';
import { sidewalkCourtesy } from '../public/npc/walking.js';

const walker = () => ({ npc:{uuid:'a',age:33}, x:-2, y:3, z:0 });
function meet(fps, choice, change = {}, pavement = () => true) {
  const courtesy = sidewalkCourtesy(pavement);
  const a = {...walker(), ...change}, dt = 1 / fps;
  const p = {x:0, y:3, z:2}, head = choice === 'step';
  if (head) { p.x = 2; p.z = 0; }
  let gap = Infinity, still = 0, nod = 0, last;
  for (let i=0; i<4*fps; i++) {
    const vx = head && i<.4*fps ? -1.4 : 0;
    const vz = head ? (vx ? 0 : 1.4) : choice === 'stop' && i>=.4*fps ? 0 : -1.4;
    p.x += vx*dt; p.z += vz*dt;
    courtesy.frame(i*dt,dt,true);
    const scale = courtesy.scale(a,1,0,1.4,p,vx,vz,i*dt,dt);
    if (a.nodAt !== last) { last = a.nodAt; nod++; }
    assert.ok(scale>=0 && scale<=1);
    if (scale===0) still+=dt;
    a.x+=dt*scale*1.4;
    gap=Math.min(gap, Math.hypot(p.x-a.x,p.z-a.z));
  }
  return {a,gap,still,nod};
}
for (const fps of [15,30,60,120]) {
  const first = meet(fps,'walk'), stop = meet(fps,'stop'), step = meet(fps,'step');
  assert.match(first.a.gl,/먼저/);
  assert.ok(first.still>.3 && first.still<2 && first.a.x>.8);
  assert.equal(first.nod,0);
  for (const r of [stop,step]) {
    assert.equal(r.nod,1);
    assert.match(r.a.gl,/고마워/);
    assert.ok(r.a.x>first.a.x+1);
  }
  for (const r of [first,stop,step]) assert.ok(r.gap>.8 && r.a.z===0);
}
for (const flag of [{xg:1},{_crossWalk:true},{y:7},{hl:true},{st:{}},{_escort:true},{kdT:1},
  {grT:1},{wv:1},{bkT:0},{npc:{uuid:'k',age:8}},{gl:'기존 인사',gm:60}]) {
  const {still,nod,a} = meet(30,'walk',flag);
  assert.equal(still+nod,0);
  assert.equal(a.gl,flag.gl);
}
assert.equal(meet(30,'walk',{},()=>false).a.gl,undefined);

// The same census ID on a new pedestrian instance must not inherit a stop.
// Also cancel on a missed step, a mode change, or a turn off the route.
for (const change of ['replace','absent','vehicle','turn','crosswalk']) {
  const c = sidewalkCourtesy(() => true), dt = 1/30;
  let a = walker();
  const p = {x:0, y:3, z:1.8};
  for (let i=0; i<30; i++) {
    if (i===6 && change==='replace') a = walker();
    if (i===6 && change==='crosswalk') a._crossWalk = true;
    c.frame(i*dt,dt,i!==6 || change!=='vehicle');
    if (i===6 && (change==='absent' || change==='vehicle')) continue;
    const turn = i===6 && change==='turn';
    const scale = c.scale(a,turn?0:1,turn?1:0,1.4,p,0,i<6?-1.4:0,i*dt,dt);
    if (i===5) assert.ok(scale<1);
    if (i>6) assert.equal(scale,1);
  }
  assert.equal(a.gl,undefined);
}

// Don't query terrain for parallel walkers or a player who was already still.
{
  const c = sidewalkCourtesy(assert.fail), a = walker();
  for (const [vx,vz] of [[0,0],[1.4,0],[-5,0],[0,1.4]])
    assert.equal(c.scale(a,1,0,1.4,{x:0,y:3,z:1.8},vx,vz,0,1/60),1);
}
console.log('[PASS] Sidewalk courtesy, crossing and stepping aside at 15/30/60/120 Hz');
