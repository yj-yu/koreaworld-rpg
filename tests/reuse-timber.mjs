import assert from 'node:assert/strict';
import {cuttingPlan,offcut,inventory,recover} from '../public/journey/fair/reuse/timber/cutting.js';
import {adjustment,heights,slide} from '../public/journey/fair/reuse/timber/fitting.js';
import {readySlots} from '../public/journey/fair/reuse/timber/plans.js';
import {commission,begin,advance,guide,results} from '../public/journey/fair/reuse/timber/workbench.js';

const sum=xs=>xs.reduce((a,b)=>a+b,0);
assert.equal(offcut(500,500),0);
assert.equal(offcut(499,500),-1);
assert.equal(offcut(502,500),-1);
assert.equal(offcut(503,500),0);
assert.equal(offcut(504,500),1);
assert.equal(recover([299,300,301]),601);
assert.equal(cuttingPlan([603],[300,300]).saved,0);
assert.equal(cuttingPlan([605],[300,300]),null);
assert.equal(cuttingPlan([606],[300,300]).saved,0);

// Assign an entire order to boards, without choosing a cutting order.
// Count the right-hand end exactly once on any board used in full.
function reference(stock,parts) {
  const used=stock.map(()=>0);
  let best=-1;
  function plan(index) {
    if (index===parts.length) {
      let saved=0;
      for (const [i,size] of stock.entries()) {
        const tail=size-used[i];
        if (tail<0&&tail!==-3) return;
        if (tail>=300) saved+=tail;
      }
      best=Math.max(best,saved);
      return;
    }
    for (let i=0;i<stock.length;i++) {
      const take=parts[index]+3;
      used[i]+=take;
      if (used[i]<=stock[i]+3) plan(index+1);
      used[i]-=take;
    }
  }
  plan(0);
  return best;
}

function checkSize(job,state) {
  const {saved,dust,scrap}=inventory(job,state.cuts);
  const joined=sum(state.cuts.map(c=>job.joints[c.piece].length));
  assert.equal(sum(job.stock),saved+dust+scrap+joined);
}

// BFS for the levelling puzzle, independent of the prefix-sum solution.
function fewest(jig) {
  const queue=[[jig.initial,0]];
  const seen=new Set();
  for (const [pads,cost] of queue) {
    if (seen.has(pads.join(','))) continue;
    seen.add(pads.join(','));
    if (pads.every((x,i)=>x+jig.base[i]===jig.target)) return cost;
    for (let i=0;i<pads.length;i++) {
      if (!pads[i]) continue;
      for (const to of [i-1,i+1]) {
        if (to<0||to>=pads.length) continue;
        const next=pads.slice();
        next[i]--;
        next[to]++;
        queue.push([next,cost+1]);
      }
    }
  }
}

for (const level of [1,2,3]) {
  for (const kind of [0,1,2]) {
    for (const month of [1,6,12]) {
      const seed=month*7919;
      const job=commission(seed,level,month,kind);
      assert.deepEqual(job,commission(seed,level,month,kind));
      assert.equal(job.best,reference(job.stock,job.joints.map(j=>j.length)));
      assert.equal(job.minimum,fewest(job.jig));
      let state=begin(job);
      assert.equal(advance(job,state,{type:'next'}),state);
      assert.equal(advance(job,state,{type:'cut',piece:0,board:-1}),state);
      const one=advance(job,state,guide(job,state));
      assert.equal(advance(job,one,{type:'cut',...one.cuts[0]}),one);
      assert.deepEqual(advance(job,one,{type:'undo'}),state);
      for (let i=0;i<40&&state.phase!=='receipt';i++) {
        checkSize(job,state);
        const move=guide(job,state);
        const next=advance(job,state,move);
        assert.notEqual(next,state);
        if (move.type!=='next') assert.deepEqual(advance(job,next,{type:'undo'}),state);
        if (move.type==='join') {
          if (!state.joins.length) {
            const blocked=job.joints.at(-1).index;
            assert.equal(advance(job,state,{type:'join',index:blocked,piece:blocked}),state);
          }
          assert.ok(readySlots(job.joints,state.joins.map(j=>j.index)).some(j=>j.index===move.index));
          assert.equal(advance(job,next,move),next);
        }
        if (move.type==='slide') {
          assert.equal(sum(state.pads),sum(next.pads));
          assert.equal(slide(state.pads,0,2),state.pads);
          assert.equal(adjustment(job.jig,next.pads).steps,adjustment(job.jig,state.pads).steps-1);
        }
        assert.equal(results(job,state).stars,0);
        state=next;
      }
      assert.equal(state.phase,'receipt');
      assert.equal(state.joins.length,job.joints.length);
      assert.ok(heights(job.jig,state.pads).every(x=>x===job.jig.target));
      assert.equal(results(job,state).stars,3);
      assert.equal(advance(job,state,{type:'undo'}),state);
    }
  }
}
console.log('Timber workshop: 27 commissions, cutting optima, material conservation, joints, levelling and undo passed.');
