// Compare both on-demand choices to an independent all-pairs computation.
// The matrices live in this offline test only.
import assert from 'node:assert/strict';
import { RAIL_DATA as data } from '../public/journey/rail-data.js';
import { createRailCore,JUMP_M } from '../public/journey/rail-core.js';
import { routesFrom,planTransfer,duration } from '../public/journey/rail-transfer-core.js';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { provinces } from '../scripts/journey/rail-provinces.mjs';

const saved = {}, rail = createRailCore(data,(a,b)=>xz(b,a),saved);
const {stations} = rail, n = stations.length;
const BIG = 1e8;
// Access is independent of the number of rides. Add one transfer per
// ride here and subtract it once at the end. Exact integer arithmetic.
const matrix = fast=>{
  const m = Array.from({length:n},()=>new Float64Array(n).fill(Infinity));
  for (let i=0;i<n;i++) m[i][i]=0;
  for (const [,,ids,t] of data.lines) {
    for (let i=0;i<ids.length;i++) for (let j=0;j<ids.length;j++) {
      const cost = Math.abs(t[i]-t[j])+data.transfer;
      const score = fast ? cost*n+1 : BIG+cost;
      m[ids[i]][ids[j]] = Math.min(m[ids[i]][ids[j]],score);
    }
  }
  for (let k=0;k<n;k++) for (let i=0;i<n;i++) {
    if (m[i][k]===Infinity) continue;
    for (let j=0;j<n;j++) m[i][j]=Math.min(m[i][j],m[i][k]+m[k][j]);
  }
  return m;
};
const distribution = [0,0,0,0,0];
let cross=0,eligible=0,added=0,faster=0,regional=0;
for (const fast of [false,true]) {
  const costs = matrix(fast);
  for (const a of stations) {
    const get = routesFrom(rail,a,fast);
    assert.equal(get(a),null);
    for (const b of stations) if (a!==b) {
      const route = get(b), rides = route.legs.length;
      // A single destination can stop before the full network search.
      // Check the exact lines and changes too: equal fares or times alone
      // are not enough to preserve a saved itinerary across a reload.
      const single = planTransfer(rail,a,b,fast);
      assert.equal(single.seconds,route.seconds);
      assert.equal(single.legs.length,rides);
      for (let i=0;i<rides;i++) {
        assert.equal(single.legs[i].line,route.legs[i].line);
        assert.equal(single.legs[i].to,route.legs[i].to);
      }
      assert.equal(route.fast,fast);
      assert.equal(route.start,a);
      assert.equal(route.end,b);
      const price = route.seconds-data.access+data.transfer;
      assert.equal(fast ? price*n+rides : BIG*rides+price,costs[a.i][b.i]);
      let previous = a, sum = data.access;
      const visited = new Set([a]);
      for (const leg of route.legs) {
        const {line,from,to,next,step} = leg;
        assert.equal(from,previous);
        assert.ok(!visited.has(to));
        visited.add(to);
        assert.equal(line.st[leg.a],from);
        assert.equal(line.st[leg.b],to);
        assert.equal(Math.sign(leg.b-leg.a),step);
        assert.equal(next,line.st[leg.a+step]);
        assert.equal(leg.seconds,Math.abs(line.seconds[leg.b]-line.seconds[leg.a]));
        sum+=leg.seconds+(from===a?0:data.transfer);
        previous=to;
      }
      assert.equal(previous,b);
      assert.equal(route.seconds,sum);
      if (Math.hypot(a.x-b.x,a.z-b.z)<JUMP_M) continue;
      const old = rail.trip(a.x,a.z,b.x,b.z);
      if (fast) {
        if (old && old.min>Math.round(sum/60)) faster++;
        continue;
      }
      eligible++;
      distribution[rides-1]++;
      if (rides<=2) {
        assert.equal(old.min,Math.round(sum/60));
      } else {
        assert.equal(old,null);
        added++;
        const u=provinces.get(a.name), v=provinces.get(b.name);
        if (u!==v) cross++;
        if (u!=='서울' && v!=='서울') regional++;
      }
    }
  }
}
// Eleven through services reduce changes without moving any journey exits.
assert.equal(eligible,47156);
assert.deepEqual(distribution,[5994,22598,16006,2534,24]);
assert.equal(added,18564);
assert.equal(cross,17868);
assert.equal(regional,18082);
assert.ok(faster>0);
assert.deepEqual(saved,{rail:{}},'planning does not issue stamps');
assert.equal(duration(3600),'1시간');
assert.equal(duration(7190,true),'2 h');

// Model an isolated island station beside another platform. Coordinates
// alone must never create a transfer or a through train.
const other = {stations:[['A',1,1],['B',2,2],['C',2,2],['D',3,3]],
  lines:[['a','a',[0,1],[0,100]],['b','b',[2,3],[0,110]]],access:90,transfer:30};
const disconnected = createRailCore(other,(a,b)=>[a,b],{});
for (const fast of [false,true]) {
  const [a,b,,d] = disconnected.stations;
  assert.equal(planTransfer(disconnected,a,d,fast,other),null);
  assert.equal(planTransfer(disconnected,a,b,fast,other).seconds,190);
  assert.equal(planTransfer(disconnected,{...a},b,fast,other),null);
}
// A direct local train is not necessarily the fastest. In fewest-change
// mode the second direct line should win even if the first is found first.
const express = {
  stations:[['A',0,0],['B',1,1],['C',2,2],['D',3,3]],
  lines:[
    ['local','local',[0,1,3],[0,80,300]],
    ['direct','direct',[3,0],[0,240]],
    ['branch','branch',[0,2],[0,35]],
    ['fast','fast',[2,3],[0,80]],
  ],
  access:50,transfer:30,
};
const services = createRailCore(express,(a,b)=>[a,b],{});
const [start,,,finish] = services.stations;
const direct = planTransfer(services,start,finish,false,express);
assert.equal(direct.seconds,290);
assert.equal(direct.legs[0].line.id,'direct');
const connection = planTransfer(services,start,finish,true,express);
assert.equal(connection.seconds,195);
assert.deepEqual(connection.legs.map(l=>l.line.id),['branch','fast']);

// Do not rely on the 219-station network fitting in one unsigned byte.
// A long chain forces a larger ride counter and crosses the sentinel.
const chain = {
  stations:Array.from({length:258},(_,i)=>['C'+i,i,i]),
  lines:Array.from({length:257},(_,i)=>['l'+i,'Line '+i,[i,i+1],[0,60]]),
  access:60,transfer:30,
};
const local = createRailCore(chain,(a,b)=>[a,b],{});
for (const fast of [false,true]) {
  const route = planTransfer(local,local.stations[0],local.stations[257],fast,chain);
  assert.equal(route.legs.length,257);
  assert.equal(route.seconds,60+257*60+256*30);
}

// The first line visits C before B. Equal-cost paths still prefer B,
// the earlier interchange in station order, in both search modes.
const tie = {stations:[['A',1,1],['B',2,2],['C',3,3],['D',4,4]],
  lines:[['a','a',[2,0,1],[0,100,200]],['b','b',[2,3,1],[0,100,200]]],access:90,transfer:30};
const tied = createRailCore(tie,(a,b)=>[a,b],{});
for (const fast of [false,true]) {
  const [a,b,,d] = tied.stations;
  assert.equal(planTransfer(tied,a,d,fast,tie).legs[0].to,b);
}

// Reverse discovery order across bit 31 and a new word. Equal-cost
// transfers must still pick the lower station ID for saved directions.
const boundary = {
  stations: Array.from({length:65},(_,i)=>['S'+i,i,i]),
  lines: [
    ['late','late',[0,32],[0,60]], ['early','early',[0,31],[0,60]],
    ['via32','via32',[32,64],[0,90]], ['via31','via31',[31,64],[0,90]],
    ['beyond','beyond',[64,63],[0,20]],
  ],
  access:30, transfer:10,
};
const edge = createRailCore(boundary,(a,b)=>[a,b],{});
const first = edge.stations[0], last = edge.stations[64];
for (const fast of [false,true]) {
  const tree = routesFrom(edge,first,fast,boundary);
  assert.equal(tree(last).legs[0].to.i,31);
  assert.equal(tree(edge.stations[63]).seconds,220);
  assert.equal(tree(edge.stations[1]),null);
  const lines = last.lines;
  Object.defineProperty(last,'lines',{configurable:true,get() {
    assert.fail('a settled destination must not expand outbound lines');
  }});
  const trip = planTransfer(edge,first,last,fast,boundary);
  Object.defineProperty(last,'lines',{configurable:true,value:lines});
  assert.deepEqual(trip.legs.map(l=>l.line.id),['early','via31']);
  assert.equal(trip.seconds,190);
  assert.equal(planTransfer(edge,first,{...last},fast,boundary),null);
}
console.log('[PASS]',{eligible,distribution,added,cross,regional,faster});
