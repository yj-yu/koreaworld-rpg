// Check the installed worker surfaces, independent of the deck profile fitter.
import assert from 'node:assert/strict';
import { roadWorker, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { inspectProfile } from '../scripts/lib/deck-grades.mjs';
import { applyRiverGrades } from '../scripts/lib/han-approaches.mjs';
import { segmentGrid } from '../scripts/lib/road-reference.mjs';
import { SEONGSU_PIERS } from '../public/structs/road-structs.js';
import { HAN_BRIDGE_PROFILES as bridges, deckYAt, offsetAt, pushBridgeWalls } from '../src/han-geo.js';

const { abs, hypot, max, min }=Math;
const build=await roadWorker(), grid=segmentGrid(52), rows=[];
for (const [tx,tz] of [
  [-5,7],[-5,8],[-5,9],[-4,9],[-3,10],[-2,10],
  [14,7],[-16,1],[-16,0],[-13,4],[-15,2],[-15,1],[17,13],[17,14],[16,14],[16,13],
  [6,11],[7,10], // Sinsa fork and the landing south of Hannam Bridge
  [9,4],[9,5],[9,6],[10,5],[10,6],[9,7],[10,7],[11,7],
  [4,8],[5,6],[5,7],[5,8],[6,6],[6,7],[6,8],[6,9],[6,10],[7,8],[7,9],[4,5],[4,6],
  [10,20],[10,21],[24,9],[-25,16],[-26,16]]) {
  const { roads, roadSegs }=build(tx,tz,true);
  for (const r of roads) if (!(r.flags&1) && r.c<=4) grid.add(r);
  for (const {pts:P,ys,w,c} of roadSegs) {
    if (c>4 || !ys) continue;
    const d=[0];
    for (let i=1;i<P.length;i++) d.push(d.at(-1)+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    const r={P,d,w,Y:Array.from(ys),pts:P.flat()};
    rows.push(r);
    grid.add(r);
  }
}
// The surveyed piers of Seongsu Bridge stand under their own ramp, clear of every carriageway and lower deck.
for (const [x,z,y,r,,dx=0,dz=0] of SEONGSU_PIERS) if (r) {
  let own=0;
  const base=terrainY(x+dx,z+dz);
  grid.near(x,z,1.5,(s,d,t)=>{ if (d<1.5 && s.r.Y && abs(height(s,t,x,z)-y)<1) own++; });
  assert.ok(own,`pier at ${x},${z} is not under its ramp`);
  assert.ok(y-base>6,`pier at ${x},${z} has no room`);
  grid.near(x+dx,z+dz,20,(s,d,t)=>{ if (d<s.r.w/2+r) assert.ok(height(s,t,x,z)>y-4,`pier at ${x},${z} blocks a road`); });
}

const fitted=rows.map(r=>({...r}));
assert.equal(applyRiverGrades(fitted),142);
// Refit the raw endpoint on the unconstrained side too. A mismatch over
// 25 cm prevents a clean solve even if the two installed profiles agree.
const joint = p => hypot(p[0]-3370.5,p[1]-5513.8)<.05;
const upstream = rows.findIndex(r=>joint(r.P.at(-1)));
const bend = rows.findIndex(r=>joint(r.P[0]));
assert.ok(upstream>=0 && bend>=0);
const tie = rows[upstream].Y.at(-1);
assert.ok(abs(tie-rows[bend].Y[0])<.01);
const replay = rows.map(r=>({...r}));
replay[upstream].Y = rows[upstream].Y.slice();
replay[upstream].Y[replay[upstream].Y.length-1] = 33.172;
applyRiverGrades(replay);
assert.ok(abs(replay[upstream].Y.at(-1)-replay[bend].Y[0])<.01);

function height(s,t,x,z) {
  const y=s.r.Y, i=s.k>>1;
  return y ? y[i-1]*(1-t)+y[i]*t : terrainY(x,z)+.15;
}

// At each transverse crossing sample across the overlapping pavement, including
// the uphill and downhill edges. These are surface separations, not headroom.
let probes=0, smallest=Infinity;
function overlap(a,b,x,z,ux,uz,order) {
  let gap=Infinity;
  for (let u=-17;u<17;u+=.65) for (let v=1-a.w/2;v<a.w/2-.5;v+=.75) {
    const X=x+u*ux-v*uz, Z=z+u*uz+v*ux;
    let da=Infinity, db=Infinity, ya, yb;
    grid.near(X,Z,max(a.w,b.w)*.55,(s,h,t)=>{
      if (h>s.r.w/2-.7) return;
      if (s.r===a && h<da) { da=h; ya=height(s,t,X,Z); }
      if (s.r===b && h<db) { db=h; yb=height(s,t,X,Z); }
    });
    if (ya==null || yb==null) continue;
    probes++;
    gap=min(gap,(ya-yb)*order);
  }
  assert.ok(Number.isFinite(gap) && gap>=5.65, // 1.1 m of slab leaves 4.55 m, over the 4.5 m a road needs
   'Separation '+gap+' at '+[x,z]);
  smallest=min(smallest,gap);
}

// On the Sinsa approach one ramp is overhead and two roads are underneath.
// The gap check on its own also passes if a crossing is missing or inverted.
const sinsa = [[3519.5,5240.8,-1],[3559.7,5179.8,1],[3566.8,5151.3,1]];
let checks=0, level=0;
for (const [j,r] of rows.entries()) {
  if (!fitted[j].constrained) continue;
  const { P,d,Y }=r, {peak,kinks}=inspectProfile(d,Y), seen=new Map();
  assert.ok(peak<=.10 && !kinks,'Gradient '+peak+' at '+P[0]);
  // Fitter permits 9 mm simplification and millimetre storage.
  assert.ok(Y.every((y,i)=>abs(y-fitted[j].Y[i])<.010),'Stale deck '+P[0]);
  for (let i=1;i<P.length;i++) {
    const [x,z]=P[i-1], dx=P[i][0]-x, dz=P[i][1]-z, len=d[i]-d[i-1];
    grid.near(x,z,len+.001,s=>{
      if (s.r===r || abs(s.u*dx+s.v*dz)>=.95*len) return;
      const det=dx*s.dz-dz*s.dx, ax=s.x-x, az=s.z-z;
      const u=(ax*s.dz-az*s.dx)/det, v=(ax*dz-az*dx)/det;
      if (!det || u<0 || u>1 || v<0 || v>1) return;
      const m=d[i-1]+u*len, X=x+u*dx, Z=z+u*dz;
      if (m<2 || m>d.at(-1)-2 || abs(m-seen.get(s.r))<.15) return;
      seen.set(s.r,m);
      const gap=Y[i-1]*(1-u)+Y[i]*u-height(s,v,X,Z), order=Math.sign(gap);
      // Behind the abutment of a level bridge the deck lies on the ground and the street crosses at grade.
      if (!s.r.Y && abs(gap)<.4) return void level++;
      overlap(r,s.r,X,Z,dx/len,dz/len,order);
      if (hypot(P[0][0]-3483.1,P[0][1]-5278.3)<.05) {
        const k=sinsa.findIndex(([a,b])=>hypot(X-a,Z-b)<1);
        if (k>=0) assert.equal(order,sinsa.splice(k,1)[0][2],'Sinsa crossing at '+[X,Z]);
      }
      checks++;
    });
  }
}
assert.deepEqual(sinsa,[],'Missing Sinsa crossing');
assert.ok(checks>=72 && probes>12000 && level<=4, level+' at grade');

let openings=0, joints=0;
for (const id of [3,4,5,17]) {
  const b=bridges[id], d=b.decks[0], ends=new Set();
  for (const r of rows) for (const k of [0,-1]) {
    const x=r.P.at(k)[0]-b.x1, z=r.P.at(k)[1]-b.z1;
    const s=x*b.ux+z*b.uz, t=z*b.ux-x*b.uz-offsetAt(b.curve,s);
    if (abs(s-d.sB)>5 || abs(t)>d.w*.5) continue;
    assert.ok(abs(r.Y.at(k)-deckYAt(d,s,t))<.17,'Joint '+[id,s,t]);
    ends.add(Math.sign(t));
    joints++;
  }
  assert.equal(ends.size,2,'Missing direction '+id);
  if (!d.exits) continue;
  for (const sign of [-1,1]) {
    const gaps=d.exits[sign<0?0:1];
    function wall(s) {
      const t=offsetAt(b.curve,s)+sign*d.w*.5;
      const p={x:b.x1+s*b.ux-b.uz*t,z:b.z1+s*b.uz+b.ux*t};
      return pushBridgeWalls(p,.8,deckYAt(d,s),{});
    }
    for (let i=0;i<gaps.length;i+=2) {
      assert.ok(wall(gaps[i]-2) && wall(gaps[i+1]+2));
      for (let s=gaps[i]+.5;s<gaps[i+1];s++) assert.ok(!wall(s),'Blocked exit '+[id,s]);
      openings++;
    }
  }
}
assert.equal(openings,10); // seven fitted by hand, three from src/han-exits.js

// Seongsu and Hannam: two approaches at each end and four slips meet the deck.
for (const [bi,name,slips] of [[16,'Seongsu',[[180,215],[685,730]]],[14,'Hannam',[[320,332],[380,425],[685,705]]]]) {
  const b=bridges[bi], d=b.decks[0], met=[];
  for (const r of rows) for (const k of [0,-1]) {
    const x=r.P.at(k)[0]-b.x1, z=r.P.at(k)[1]-b.z1;
    const s=x*b.ux+z*b.uz, t=z*b.ux-x*b.uz;
    if (s<d.sA || s>d.sB || abs(t)>d.w*.5+2) continue;
    assert.ok(abs(r.Y.at(k)-deckYAt(d,s,t))<.17,name+' joint '+[s,t,r.Y.at(k)]);
    met.push(s);
  }
  assert.ok(met.filter(s=>s<d.sA+25).length===2 && met.filter(s=>s>d.sB-29).length===2);
  for (const [a,z] of slips) assert.ok(met.filter(s=>s>a && s<z).length>=(bi===16 ? 2 : 1),name+' slip '+[a,z]);
  function wall(s,side) {
    const p={x:b.x1+s*b.ux-side*b.uz*d.w*.5,z:b.z1+s*b.uz+side*b.ux*d.w*.5};
    return pushBridgeWalls(p,.8,deckYAt(d,s),{});
  }
  for (const side of [-1,1]) {
    const gaps=d.exits[side<0?0:1];
    for (let i=0;i<gaps.length;i+=2) {
      assert.ok((gaps[i]===d.sA || wall(gaps[i]-2,side)) && wall(gaps[i+1]+2,side));
      for (let s=gaps[i]+.5;s<gaps[i+1];s++) assert.ok(!wall(s,side),'Blocked slip '+[s,side]);
    }
  }
}
// Heights against the survey. Hannam-daero: over Itaewon-ro the flyover is up and the street below it, north of there both lie together.
for (const [x,z,up,down] of [[2597,3651,22.7,15],[2628,3704,23.1,15.4],[2458,3413,17.5,17.4],[2193,2800,52.6,44.4],
  // Hannam Bridge ramps: Dokseodang-ro below its upper road, Gangbyeonbuk-ro, Olympic-daero, the bank at the north end.
  [3286,3304,26,20],[3090,3840,19.2,18.5],[3660,4437,18.3,18],[2765,3932,24.2,21.5]]) {
  let top=-Infinity;
  grid.near(x,z,4,(s,d,t)=>{ if (d<4 && s.r.Y) top=max(top,height(s,t,x,z)); });
  assert.ok(abs(top-up)<1,`Hannam-daero deck ${top} at ${x},${z}`);
  assert.ok(abs(terrainY(x,z)-down)<1.6,`Hannam-daero ground ${terrainY(x,z)} at ${x},${z}`);
}
console.log('Han riverbanks, Sinsa and Tancheon',joints,'joints',openings,'openings',checks,'crossing directions',probes,'samples',smallest.toFixed(2),'m minimum');
