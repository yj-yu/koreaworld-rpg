import assert from 'node:assert/strict';
import { outsideStride, fullWalkerLimit, outerWalkerLimit } from '../public/npc/ambient-budget.js';

// Allow longer path sampling only under sustained CPU pressure.
assert.equal(outsideStride(0,1/60,.6),0);
assert.equal(outsideStride(0,1/60,.61),8);
assert.equal(outsideStride(8,1/30,.51),8);
assert.equal(outsideStride(8,1/20,.51),4);
assert.equal(outsideStride(4,1/30,.44),0);
assert.equal(outsideStride(8,1/10,.9),0);
assert.equal(outsideStride(4,0,.9),0);

// Both tiers spend a single frame allowance. Previously at .65 ms the
// full tier shrank, but the lighter tier still spawned more pedestrians.
for (const ms of [.61,.65,.71,.8,1.2]) {
  assert(fullWalkerLimit(700,900,300,ms)<700);
  assert(outerWalkerLimit(400,800,16,ms)<400);
}
for (const ms of [.45,.5,.58,.60]) {
  assert.equal(fullWalkerLimit(700,900,300,ms),700);
  assert.equal(outerWalkerLimit(400,800,16,ms),400);
}
assert.equal(outerWalkerLimit(100,800,25,.3),97);
assert.equal(outerWalkerLimit(100,800,20,.3),100);
assert.equal(outerWalkerLimit(100,800,16,.3),101);
assert.equal(outerWalkerLimit(0,0,16,.2),0);
assert.equal(fullWalkerLimit(70,70,300,2),70);

// Simulate two street refreshes at 30 fps with no time to spare, then
// restore headroom. No instantaneous population reset or infinite growth.
for (const [max,floor,outer] of [[900,300,800],[280,160,200]]) {
  let n = max, tail = outer;
  for (let i=0;i<120;i++) {
    const next = fullWalkerLimit(n,max,floor,.89);
    const light = outerWalkerLimit(tail,outer,16,.89);
    assert(next>=floor && n-next<=5);
    assert(light>=0 && tail-light<=8);
    n = next;
    tail = light;
  }
  assert.equal(n,floor);
  assert.equal(tail,0);
  for (let i=0;i<1000;i++) {
    n = fullWalkerLimit(n,max,floor,.4);
    tail = outerWalkerLimit(tail,outer,16,.4);
    assert(n<=max && tail<=outer);
  }
  assert.equal(n,max);
  assert.equal(tail,outer);
}
console.log('[PASS] Shared pedestrian tier limits, recovery and phone bounds');
