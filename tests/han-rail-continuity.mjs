// Cross-check the baked beams against the live Seoul and regional rail tiles.
import assert from 'node:assert/strict';
import { Scene, Raycaster, Vector3 } from 'three';
import { setHanRiverData } from '../src/hanriver.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { readFileSync, readdirSync } from 'node:fs';
import { airportRun, tileApproach, spans } from '../public/props-ext/han-tracks.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { HAN_BRIDGE_PROFILES, bends, offsetAt, bridgeCeilAt, bridgeSurfaceAt, deckYAt } from '../src/han-geo.js';
import { surveyed } from '../src/han-survey.js';
import { HAN_RIVER as river } from '../scripts/lib/han-river.mjs';

const key = ([x,z]) => x+','+z;
const ends = new Map(), line7 = new Map();
let airport = 0;
for (const file of [...readdirSync('public/rail').map(f=>'rail/'+f),'korea/rw_-1_-1.json']) {
  const rows = JSON.parse(readFileSync('public/'+file)).t;
  const regional = file.startsWith('korea');
  for (const [cls,a] of regional ? rows : Object.values(rows).flat()) {
    let x=0,z=0,h=0;
    const points = [];
    for (let j=0;j<a.length;j+=3) {
      x+=a[j]; z+=a[j+1]; h+=a[j+2];
      points.push([x/10,z/10,(h>>2)/10,h&3]);
    }
    const p = tileApproach(cls,points);
    if (p.length<2) continue;
    if (cls===1 && !regional) for (let i=1;i<p.length;i++) {
      const a=p[i-1], b=p[i];
      if (a[0]<7780 || a[0]>8140 || a[1]<3000 || a[1]>4000) continue;
      for (const [u,v] of [[a,b],[b,a]]) {
        if (!line7.has(key(u))) line7.set(key(u),[]);
        line7.get(key(u)).push(v);
      }
    }
    for (const q of [p[0],p.at(-1)]) {
      if (q[3]===1) ends.set(key(q),q[2]+(regional ? heightAt(q[0],q[1]) : 0));
    }
    if (regional && cls===0) {
      const run = airportRun(p);
      if (run!==p) {
        assert.ok(river.rail[1].some(l=>[run[0],run.at(-1)].some(e=>key(e)===key(l[0]))));
        airport++;
      }
    }
    for (const [x,z] of p) assert.ok(!(x>-2650 && x< -1950 && z>4920 && z<5530),
      'duplicate tile railway on water '+[x,z]);
  }
}
assert.equal(airport,2);
assert.deepEqual(river.rail,spans(river.packed,bends,offsetAt, surveyed));
assert.deepEqual(Object.keys(river.rail),['1','6','10','12','15','18','20']);
assert.equal(river.rail[10].length,6);
let matched=0, portals=0;
for (const [id,paths] of Object.entries(river.rail)) for (const path of paths) {
  for (const p of [path[0],path.at(-1)]) {
    if (id==='18' && p===path[0]) {
      assert.ok(p[2]<heightAt(p[0],p[1]),'Cheongdam tunnel portal');
      portals++;
    } else {
      assert.ok(Math.abs(ends.get(key(p))-p[2])<.01,'missing approach '+[id,...p]);
      matched++;
    }
  }
  for (let j=1;j<path.length;j++) {
    const [x,z,y] = path[j-1], [X,Z,Y] = path[j];
    assert.ok(Math.abs(y-Y)<.09*Math.hypot(X-x,Z-z),'steep approach '+id);
    if (['1','6','10','20'].includes(id)) {
      const u=(x+X)/2, v=(z+Z)/2, level=(y+Y)/2+.3;
      assert.ok(Math.abs(bridgeSurfaceAt(u,v,0)-level)<.01);
      assert.ok(Math.abs(bridgeCeilAt(u,v,level-3,level)-level+1.85)<.01);
    }
  }
}
assert.equal(matched,34);
assert.equal(portals,2);
// Walk both real tile chains from the river through the 119 m gaps
// to the mapped line 7 tunnel. No floating end or jump at a tile change.
const cd=HAN_BRIDGE_PROFILES[18];
const station=([x,z])=>(x-cd.x1)*cd.ux+(z-cd.z1)*cd.uz;
const visited=new Set();
for (const line of river.rail[18]) {
  let q=line.at(-1);
  while (station(q)<1958) {
    assert.ok(!visited.has(key(q)),'line 7 tracks merged');
    visited.add(key(q));
    const next=line7.get(key(q))?.filter(p=>station(p)>station(q));
    assert.equal(next?.length,1,'line 7 break at '+key(q));
    const [n]=next;
    assert.ok(Math.abs(n[2]-q[2])<.09*Math.hypot(n[0]-q[0],n[1]-q[1]),JSON.stringify([q,n]));
    q=n;
  }
  assert.ok(q[2]+5<heightAt(q[0],q[1]),'line 7 north tunnel portal');
}
console.log('[PASS] Han rail spans, 34 elevated approaches and 2 tunnel portals');

// Loading the records alone cannot catch a rail dropped from the low-spec
// render. Probe visible triangles with neither bank's local tile present.
setHanRiverData(river);
const system = buildHanRiverSystem(new Scene(), SEOUL_ORIGIN);
system.update(0, null, 'night', true);
const targets = [];
system.group.traverseVisible(o => { if (o.isMesh) targets.push(o); });
const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, .4);
let probes = 0;
for (const [id,paths] of Object.entries(river.rail)) for (const path of paths) {
  for (let j=1; j<path.length; j++) {
    const [x,z,h] = path[j-1], [X,Z,H] = path[j];
    const length = Math.hypot(X-x,Z-z);
    // Both rail heads at standard gauge and the bed at each joint and midpoint.
    for (const t of [0,.5,1]) for (const offset of [-.7175,0,.7175]) {
      const px = x+(X-x)*t-(Z-z)*offset/length;
      const pz = z+(Z-z)*t+(X-x)*offset/length;
      const y = h+(H-h)*t+(offset ? .47 : .3);
      ray.ray.origin.set(px,y+.2,pz);
      const hits = ray.intersectObjects(targets,false);
      assert.ok(hits.some(hit => Math.abs(hit.point.y-y)<.005),
        'missing low-spec rail surface '+[id,j,px,pz,y,offset]);
      probes++;
    }
  }
}
// A buried rail can still be hit by a ray starting just above it. At
// Dongho look down from above the raised median and check the FIRST hit.
{
  const b=HAN_BRIDGE_PROFILES[15], d=b.decks[0];
  const at=([x,z])=>(x-b.x1)*b.ux+(z-b.z1)*b.uz;
  let hidden=0, count=0;
  for (const path of river.rail[15]) {
    for (const [lo,hi] of [[d.sA-8,d.sa],[d.sb,d.sB+8]]) for (let s=lo+.5;s<hi;s++) {
      const j=path.findIndex(p=>at(p)>s);
      const a=path[j-1], e=path[j], t=(s-at(a))/(at(e)-at(a));
      const dx=e[0]-a[0], dz=e[1]-a[1], len=Math.hypot(dx,dz);
      const h=a[2]+(e[2]-a[2])*t+.47;
      const deck=deckYAt(d,Math.max(d.sA,Math.min(d.sB,s)));
      for (const k of [-.7175,.7175]) {
        ray.ray.origin.set(a[0]+dx*t-dz*k/len,deck+.8,a[1]+dz*t+dx*k/len);
        const hit=ray.intersectObjects(targets,false)[0];
        if (!hit || Math.abs(hit.point.y-h)>.008 || h<deck+.55) hidden++;
        count++;
      }
    }
  }
  console.log('Dongho hidden rail heads',hidden,'of',count);
  assert.equal(hidden,0);
}
// Cast upwards from a line 7 carriage roof to catch a truss or pier
// penetrating the line even when the mathematical deck has clearance.
const roof=new Raycaster(new Vector3(),new Vector3(0,1,0),0,4.9);
for (const line of river.rail[18]) {
  const [x,z,y]=line.at(-2), [X,Z,Y]=line.at(-1);
  // Probe every north pier, including the obsolete upper-pier sites.
  for (const i of [697,765,833,901,930,950,969,972,991,1006]) {
    const f=(i-station([x,z]))/(station([X,Z])-station([x,z]));
    roof.ray.origin.set(x+(X-x)*f,y+(Y-y)*f+.48,z+(Z-z)*f);
    assert.equal(roof.intersectObjects(targets,false).length,0,'line 7 clearance '+i);
  }
}
// The northbound lane runs beside the eastern track of Jamsil Railway
// Bridge. Check the actual low-spec mesh separately from the vehicle surface.
// The two slabs must not overlap, even where their elevations coincide.
{
  const b = HAN_BRIDGE_PROFILES[20];
  const [a,c] = river.rail[20][1], len = Math.hypot(c[0]-a[0],c[1]-a[1]);
  let margin = Infinity, probes = 0;
  for (let s=0; s<=1190; s+=10) {
    for (const l of [5.05,8.55,12.05]) {
      const x=b.x1+s*b.ux-l*b.uz, z=b.z1+s*b.uz+l*b.ux;
      const y=bridgeSurfaceAt(x,z,0);
      assert.ok(y>27 && y<35,'missing Jamsil side deck');
      ray.ray.origin.set(x,y+.2,z);
      assert.ok(ray.intersectObjects(targets,false).some(h=>Math.abs(h.point.y-y)<.005),
        'missing low-spec Jamsil road at '+[s,l]);
      const side=((z-a[1])*(c[0]-a[0])-(x-a[0])*(c[1]-a[1]))/len;
      margin=Math.min(margin,side-2.25-.1);
      probes++;
    }
  }
  // Probe both triangles of the skewed join. The approach road is absent
  // in this scene, so it cannot mask a missing or flat bridge face.
  for (const s of [-78.6,-77.8,-77,-76,-75.1]) for (const off of [-2.8,0,2.8]) {
    const l=11.14-(s+78.7)*2.29/3.7+off;
    const x=b.x1+s*b.ux-l*b.uz, z=b.z1+s*b.uz+l*b.ux;
    const y=bridgeSurfaceAt(x,z,0);
    assert.ok(y>28 && y<29);
    assert.ok(Math.abs(bridgeCeilAt(x,z,y-2,y)-y+1.4)<.005,'Jamsil entry underside');
    ray.ray.origin.set(x,y+.2,z);
    assert.ok(ray.intersectObjects(targets,false).some(h=>Math.abs(h.point.y-y)<.005),
      'Jamsil entry triangles disagree with collision '+[s,l,y]);
    probes++;
  }
  assert.ok(margin>.75,'road against rail slab '+margin);
  console.log('[PASS] Jamsil side deck probes',probes,'rail margin',margin.toFixed(2));
}
system.dispose();
console.log('[PASS] Low-spec Han crossings, rail and bed probes',probes);
