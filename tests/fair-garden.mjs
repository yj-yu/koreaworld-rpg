import assert from 'node:assert/strict';
import {
  seedPlan,randomSource,reviewBeds,plantHint,position
} from '../public/journey/fair/garden/seedlings.js';
import {turn,rotations,canal,waterHint,flow} from '../public/journey/fair/garden/channels.js';
import {produce,gate,walk,travel,pickHint,routeSolver} from '../public/journey/fair/garden/picking.js';
import {parcels,delivery,basketHint} from '../public/journey/fair/garden/baskets.js';

for (let mask=1;mask<16;mask++) {
  assert.equal(turn(turn(turn(turn(mask)))),mask);
  const all=rotations(mask);
  assert.equal(all.length,mask===15 ? 1 : [5,10].includes(mask)?2:4);
}
assert.equal(position(5),'C2');
assert.equal(position(7,4),'D2');
assert.equal(walk(gate,7),1);
assert.equal(walk(0,8),4);
assert.equal(walk(8,gate),2);

// Compare the memoized path with enumerated trips, including early returns,
// on a smaller site so all possible paths fit in routine CI.
function tripLengths(plots,limit) {
  const lengths=[];
  function step(active,left,at,steps) {
    if (!active.length) {
      lengths.push(steps+walk(at,gate));
      return;
    }
    for (const next of active) {
      if (next.weight>left) continue;
      step(active.filter(p=>p!==next),left-next.weight,next.plot,steps+walk(at,next.plot));
    }
    if (at!==gate) step(active,limit,gate,steps+walk(at,gate));
  }
  step(plots,limit,gate,0);
  return Math.min(...lengths);
}
for (let limit=3;limit<=7;limit++) {
  const plots=[1,2,3,1,3].map((weight,plot)=>({plot,weight}));
  assert.equal(routeSolver(plots,limit).steps,tripLengths(plots,limit));
}

let compostChecks=0, valveCount=0, cratePlans=0;
const seasons=new Set(), networks=new Set();
for (let month=1;month<=12;month++) for (const level of [1,2,3]) {
  const rand=randomSource(month*137+level,'대전 유성구',month);
  const seeds=seedPlan(rand,level,month);
  assert.equal(seeds.season,[3,3,0,0,0,1,1,1,2,2,2,3][month-1]);
  seasons.add(seeds.season);
  assert.equal(seeds.fixed.filter(n=>n>=0).length,4-level);
  assert.equal(new Set(seeds.crops.map(c=>c.name[0])).size,3);
  assert.deepEqual(seeds,seedPlan(randomSource(month*137+level,'대전 유성구',month),level,month));
  // Obtain an independent minimum over every way of placing the remaining
  // seedlings, permitting conflicts in intermediate positions.
  const p=seeds.fixed.slice();
  let cheapest=Infinity;
  function place(i) {
    if (i===p.length) {
      compostChecks++;
      const count=[0,0,0];
      let cost=0;
      for (let j=0;j<p.length;j++) {
        if (++count[p[j]]>3 || (j%3 && p[j-1]===p[j]) || p[j-3]===p[j]) return;
        cost+=seeds.cost[j][p[j]];
      }
      cheapest=Math.min(cheapest,cost);
      return;
    }
    if (seeds.fixed[i]>=0) place(i+1);
    else for (let k=0;k<3;k++) {
      p[i]=k;
      place(i+1);
    }
  }
  place(0);
  assert.equal(cheapest,seeds.best);
  const places=seeds.fixed.slice();
  for (let i=0;i<9;i++) {
    const hint=plantHint(seeds,places);
    if (!hint) break;
    assert.equal(places[hint.plot],-1);
    places[hint.plot]=hint.crop;
  }
  assert(reviewBeds(seeds,places).ready);
  assert.equal(reviewBeds(seeds,places).total,seeds.best);
  const wrong=places.findIndex((_,i)=>seeds.fixed[i]<0);
  const broken=places.slice();
  broken[wrong]=places[wrong<3 ? wrong+3 : wrong-3];
  assert(!reviewBeds(seeds,broken).ready);
  assert.equal(plantHint(seeds,broken).crop,-1);
  const board=canal(rand,level,places);
  networks.add(board.initial.join());
  assert(!flow(board,board.initial).complete);
  assert(board.goals.length>0);
  const pipes=board.initial.slice();
  for (let n=0;n<board.best;n++) {
    const i=waterHint(board,pipes);
    assert(i>=0 && pipes[i]!==15);
    pipes[i]=turn(pipes[i]);
    valveCount++;
  }
  assert.equal(waterHint(board,pipes),-1);
  const state=flow(board,pipes);
  assert(state.complete);
  assert.equal(state.fed,9);
  assert.equal(state.distance[board.source],0);
  assert.equal(state.leaks.size,0);
  // Recount all connected ends, including dry ones, to verify a tree.
  const ends=pipes.reduce((n,m)=>n+m.toString(2).replaceAll('0','').length,0);
  assert.equal(ends,2*(pipes.length-1));
  assert.throws(()=>produce(level,places,board,board.initial));
  const game=produce(level,places,board,pipes);
  assert.throws(()=>travel(game,[gate]));
  assert.throws(()=>travel(game,[0,0]));
  const run=travel(game,game.best.route);
  assert(run.ready && run.complete && run.at===gate);
  assert.equal(run.picked.size,9);
  assert.equal(run.steps,game.best.steps);
  const seq=[];
  if (month===level) {
    for (const id of game.best.route) {
      assert.equal(pickHint(game,seq),id);
      seq.push(id);
    }
    assert.equal(pickHint(game,seq),undefined);
  }
  const pack=parcels(rand,game.plots,game.best.route);
  assert.equal(pack.items.length,9);
  assert.equal(pack.solutions.length>0,true);
  for (const solution of pack.solutions) {
    const end=delivery(pack,solution);
    assert(end.complete);
    assert.equal(end.cost,pack.best);
    assert(end.boxes.every(b=>b.contents.length===3));
    cratePlans++;
  }
  const bins=[];
  for (let j=0;j<9;j++) bins.push(basketHint(pack,bins));
  assert.deepEqual(bins,pack.solutions[0]);
  assert.equal(basketHint(pack,[3]),'undo');
  assert(!delivery(pack,[0,0,0,0,1,1,2,2,2]).complete);
}
assert.equal(seasons.size,4);
assert.equal(networks.size,36);
console.log({compostChecks,valveCount,cratePlans});
