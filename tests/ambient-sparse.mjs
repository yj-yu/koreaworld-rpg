// Slot order is part of the simulation: companions and taxi callbacks
// refer to slots, not to the index in a compacted list.
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { walkerProjection } from '../public/npc/ambient-budget.js';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';

function street(z) {
  return {
    x: 0, z, p: [-230, z, 0, z, 230, z], u: [0, 230, 460], l: 460,
    c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, y0: 0, y1: 0, n0: [], n1: []
  };
}
function environment() {
  return {
    nets: [{ chs: [-60, -20, 20, 60].map(street) }], px: 0, pz: 0,
    pairs: .3, ground: (x, z) => (x + z) / 200, density: () => .03,
    ok: () => true, walk: () => true, seen: () => false
  };
}

function bounds(sim) {
  const { ch, tail } = sim;
  assert.equal(sim.slotEnd, ch.findLastIndex(Boolean) + 1);
  assert.equal(sim.tailEnd, tail.tc.findLastIndex(Boolean) + 1);
  assert.equal(sim.live, ch.filter(Boolean).length);
  assert.equal(tail.live, tail.tc.filter(Boolean).length);
  for (let b = 0; b < sim.tailEnd; b++) {
    if (!tail.tc[b] || tail.tlead[b] < 0) continue;
    assert.ok(tail.tc[tail.tlead[b]], 'a companion cannot outlive its leader');
  }
}

const crowd = createAmbientSim(900, ambRand(302), 800);
const env = environment();
const tick = () => crowd.frame(1 / 30, env);
tick();
bounds(crowd);
assert.ok(crowd.slotEnd > 4 && crowd.slotEnd < 80);
assert.ok(crowd.tailEnd > 4 && crowd.tailEnd < 80);

// A taxi picks up someone in the middle. No slot above it moves, and
// the final walker must keep stepping even when live < slotEnd.
const last = crowd.slotEnd - 1;
const seed = crowd.seed[last];
crowd.board(1);
assert.equal(crowd.slotEnd, last + 1);
assert.equal(crowd.seed[last], seed);
bounds(crowd);
crowd.board(last);
assert.equal(crowd.slotEnd, last);
tick();
bounds(crowd);
assert.ok(crowd.ch[1], 'the first vacant slot is reused');

let gaps = 0;
for (let f = 0; f < 1800; f++) {
  env.px = Math.sin(f * .005) * 130;
  env.netsChanged = f % 150 === 0;
  env.tcap = f % 300 < 150 ? 45 : 160;
  env.density = () => f % 300 < 150 ? .04 : .32;
  tick();
  if (f % 10 === 0) bounds(crowd);
  if (crowd.tailEnd > crowd.tail.live) gaps++;
}
assert.ok(gaps > 0, 'the outer pool had holes during the walk');
assert.ok(crowd.stats.handIn && crowd.stats.handOut, 'both handoff directions were exercised');
crowd.clear();
bounds(crowd);
assert.equal(crowd.slotEnd + crowd.tailEnd, 0);
tick();
bounds(crowd);
assert.ok(crowd.slotEnd && crowd.tailEnd, 'both pools refill after clear');
console.log('[PASS] sparse walker slots, companion links, handoffs and clear');

// The same straight streets with a busy or idle CPU. Off-camera bodies
// keep moving between path samples, including on the first frame back.
function measureWalk(stride, dt, lens) {
  const sim = createAmbientSim(300, ambRand(765));
  let checks = 0;
  const rows = lens ? [-148, -124, -102, -95] : [-103, -93, 87, 100];
  const e = { ...environment(), nets: [{chs:rows.map(street)}],
    pairs:0, density:()=>.08, hidden:()=>{ checks++; return false; } };
  for (let f=0; f<95; f++) sim.frame(dt,e);
  const ids = sim.seed.slice(), x = sim.x.slice(), z = sim.z.slice(), phase = sim.ph.slice();
  const travel = new Float32Array(ids.length);
  checks = 0;
  e.outsideStride = stride;
  if (lens) walkerProjection(e,lens.camera,lens.height);
  let moving = 0, peak = 0, work;
  for (let f=0; f<72; f++) {
    if (!lens) sim.outside.fill(f<56 ? 2 : 0);
    else if (f===56) {
      lens.camera.zoom=4;
      lens.camera.updateProjectionMatrix();
      walkerProjection(e,lens.camera,lens.height);
    }
    sim.frame(dt,e);
    if (f===55) work=checks;
    for (let i=0;i<sim.slotEnd;i++) if (sim.ch[i] && sim.seed[i] === ids[i]) {
      const d=Math.hypot(sim.x[i]-x[i],sim.z[i]-z[i]);
      peak=Math.max(peak,d);
      travel[i]+=d;
      if (d>.002 && sim.ph[i] !== phase[i]) moving++;
      x[i]=sim.x[i]; z[i]=sim.z[i]; phase[i]=sim.ph[i];
    }
  }
  const moved=travel.filter(t=>t>1).length;
  assert.ok(moved>4 && moving > moved*40 && peak < 2.71*dt, [moved,moving,peak]);
  assert.ok(checks-work>0);
  for (let i=0;i<sim.slotEnd;i++) if (sim.ch[i]) sim.outside[i]=2;
  sim.clear();
  assert.ok(!sim.outside.some(Boolean));
  return {work,moved,peak,moving,back:checks-work};
}
for (const dt of [1/30,1/60]) {
  const standard=measureWalk(0,dt), busy=measureWalk(8,dt);
  assert.ok(busy.work < standard.work*.8);
  assert.ok(busy.moved >= standard.moved*.85);

  // All four streets stay in front of the camera. Projecting more
  // pixels by zoom or a taller render target restores the usual rate.
  function lens(stride, zoom=1, height=900, eyeZ=0) {
    const camera=new PerspectiveCamera(70,16/9,.3,3000);
    camera.position.z=eyeZ;
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return measureWalk(stride,dt,{camera,height});
  }
  const full=lens(0), distant=lens(8);
  assert.ok(distant.work < full.work*.8);
  assert.equal(distant.moved,full.moved);
  assert.equal(distant.moving,full.moving);
  assert.equal(distant.back,full.back);
  assert.deepEqual(lens(8,4),full);
  assert.deepEqual(lens(8,1,3600),full);
  assert.deepEqual(lens(8,1,900,-92),full);
}
