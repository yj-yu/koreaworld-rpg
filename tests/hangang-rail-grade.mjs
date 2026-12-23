// Use the original station approach tiles. Check both loaded directions,
// including the short joint north of the B span and the road underpasses.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Scene, Ray, Vector3 } from 'three';
import { setHanRiverData } from '../src/hanriver.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { crossings, tileApproach, approachPier } from '../public/props-ext/han-tracks.js';
import { decodeTerrainTile, decodeChunk } from '../src/chunk-format.js';
import { hangangSupports } from '../scripts/lib/hangang-rail.mjs';
import { sampleTri } from '../src/streamer.js';

const dem = new Map(), ends = new Map(), towardGround = new Map();
const pointKey = ([x,z]) => x+','+z;
const data = JSON.parse(readFileSync('public/data/han-river.json'));
const [, ,x0,z0,ux,uz] = data.packed[10];
const station = ([x,z]) => (x-x0)*ux+(z-z0)*uz;
const axis = crossings[10][0], middle = (station(axis[0])+station(axis.at(-1)))/2;
const fromMidspan = p => Math.abs(station(p)-middle);
function ground(x,z) {
  const key = Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if (!dem.has(key)) {
    const b = readFileSync('public/chunks/height_'+key+'.bin');
    dem.set(key,decodeTerrainTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)));
  }
  const t = dem.get(key);
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
let elevated = 0, worst = 0, joins = 0;
for (const id of ['-1_1','-1_0']) {
  const rows = JSON.parse(readFileSync('public/rail/s_'+id+'.json')).t;
  for (const [cls, raw] of Object.values(rows).flat()) {
    if (cls !== 0) continue;
    let x = 0, z = 0, h = 0;
    const points = [];
    for (let k = 0; k < raw.length; k += 3) {
      x += raw[k]; z += raw[k+1]; h += raw[k+2];
      points.push([x/10,z/10,(h >> 2)/10,h & 3]);
    }
    const path = tileApproach(0,points);
    if (!path.approach) continue;
    let changes = 0;
    for (const [i,q] of path.entries()) {
      const key = pointKey(q);
      if (ends.has(key)) assert.deepEqual(q,ends.get(key));
      ends.set(key,q);
      const a = path[i-1];
      if (!a || a[3] !== 1 && q[3] !== 1) continue;
      if (a[3] !== q[3]) changes++;
      worst = Math.max(worst,Math.abs(q[2]-a[2])/Math.hypot(q[0]-a[0],q[1]-a[1]));
      // Trace away from the river until the approach reaches a
      // ground-level tile. Adjacent tiles can store paths in reverse.
      const [near,far] = fromMidspan(a) < fromMidspan(q) ? [a,q] : [q,a];
      const start = pointKey(near);
      if (!towardGround.has(start)) towardGround.set(start,[]);
      towardGround.get(start).push(far);
      elevated++;
    }
    assert.ok(changes <= 1, 'no repeated rise and dip within an approach');
    joins += changes;
  }
}
assert.ok(joins >= 12 && worst < .07, 'bounded grade from both ends to terrain');
for (const p of tileApproach(0,[[-1853.3,4714.7,16.5,0],[-1860.8,4723.8,15.2,0]])) {
  assert.equal(p[3],1);
  assert.deepEqual(p,ends.get(p[0]+','+p[1]));
}
// Checking the two bank anchor heights alone misses a disconnected
// intermediate segment. Trace each independent ramp to its first ground point.
function reachesGround(start) {
  const pending = [start], seen = new Set();
  while (pending.length) {
    const q = pending.pop(), key = pointKey(q);
    if (seen.has(key)) continue;
    seen.add(key);
    if (q[3] === 0) return true;
    pending.push(...(towardGround.get(key) || []));
  }
  return false;
}
let clearance = Infinity;
for (const line of crossings[10]) {
  for (const [x,z,h] of [line[0],line.at(-1)]) {
    assert.deepEqual(ends.get(x+','+z),[x,z,h,1]);
    assert.equal(approachPier(x,z),false);
    assert.ok(reachesGround([x,z,h,1]),'disconnected rail approach at '+[x,z]);
  }
  for (let k = 1; k < line.length; k++) {
    const [x,z,h] = line[k-1], [X,Z,H] = line[k], length = Math.hypot(X-x,Z-z);
    for (let d = 0; d <= length; d += .5) {
      const f = d/length, px = x+(X-x)*f, pz = z+(Z-z)*f;
      const s = station([px,pz]);
      if (s > 99 && s < 1052) continue;
      // Deck underside 1.55 m below track base, road crown 0.115 m above DEM.
      clearance = Math.min(clearance,h+(H-h)*f-1.55-ground(px,pz)-.115);
    }
  }
}
console.log({elevated,joins,worst,clearance});
assert.ok(clearance >= 5);

// Compare the actual rendered pier footprints to the road edges. The
// centreline, pier spacing and vertical datum are game estimates.
assert.deepEqual(data.hangang,hangangSupports(data.packed,data.rail));
setHanRiverData(data);
const system = buildHanRiverSystem(new Scene(), SEOUL_ORIGIN);
system.update(0,null,'night',true);
const banks = [];
for (let tx=-6; tx<=-4; tx++) for (let tz=9; tz<=11; tz++) {
  const file = 'public/chunks/c_'+tx+'_'+tz+'.bin';
  if (!existsSync(file)) continue;
  const { roads } = decodeChunk(new Uint8Array(readFileSync(file)).buffer);
  for (const {pts:p,c,w} of roads) if (c<=3) {
    for (let i=2; i<p.length; i+=2) banks.push([p[i-2],p[i-1],p[i],p[i+1],w/2]);
  }
}
const rows = new Map(), underside = [], caps = [];
const supports = Array.from({length:29},(_,i)=>i<8 ? 145+60*i : 625+20*(i-8));
const walls = supports.map(()=>[]), envelope = [];
const rowAt = s => supports.findIndex(site => Math.abs(site-s)<2.7);
let minGap = Infinity;
system.group.updateMatrixWorld(true);
system.group.traverseVisible(o => {
  if (!o.isMesh) return;
  const {position:p,normal:n} = o.geometry.attributes;
  if (!n) return;
  const idx = o.geometry.index;
  for (let i=0; i<idx.count; i+=3) {
    const j = idx.getX(i), ny = n.getY(j);
    const s = station([p.getX(j),p.getZ(j)]);
    if (s < -50 || s>1150 || Math.abs((p.getZ(j)-z0)*ux-(p.getX(j)-x0)*uz)>100) continue;
    const face = [0,1,2].map(k=>new Vector3().fromBufferAttribute(p,idx.getX(i+k)).applyMatrix4(o.matrixWorld));
    if (face.some(v=>v.y>23)) envelope.push(face);
    if (Math.abs(ny)<.99) {
      walls[rowAt(s)]?.push(face);
      continue;
    }
    (ny<0 ? underside : caps).push(face);
  }
  for (let i=0;i<p.count;i++) {
    // Downward-facing foundation caps, 3 m below the water.
    if (n.getY(i)>-.99 || Math.abs(p.getY(i)-(system.waterY-3))>.01) continue;
    const x = p.getX(i), z = p.getZ(i);
    const s = (x-x0)*ux+(z-z0)*uz, lateral = (z-z0)*ux-(x-x0)*uz;
    if (Math.abs(lateral)>100 || s< -50 || s>1150) continue;
    const row = rowAt(s);
    assert.ok(row>=0,'misaligned pier '+[x,z]);
    if (!rows.has(row)) rows.set(row,new Set());
    rows.get(row).add(x+','+z);
    for (const [a,b,A,B,half] of banks) {
      const dx = A-a, dz = B-b;
      const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
      minGap = Math.min(minGap,Math.hypot(x-a-t*dx,z-b-t*dz)-half);
    }
  }
});
// A foundation can survive even if its column stops short of the deck.
// At each track centre shoot up from below the beam and down from inside
// the beam. The two front-facing surfaces must meet within 1 cm.
const ray = new Ray(), hit = new Vector3();
function cast(x,z,y,dir,faces) {
  ray.origin.set(x,y,z);
  ray.direction.set(0,dir,0);
  let gap = Infinity;
  for (const [a,b,c] of faces) {
    if (ray.intersectTriangle(a,b,c,true,hit)) gap = Math.min(gap,Math.abs(hit.y-y));
  }
  return y+dir*gap;
}
for (const row of rows.keys()) for (const [track,line] of crossings[10].entries()) {
  const s = supports[row], i = line.findIndex(q=>station(q)>=s);
  assert.ok(i>0,'track missing at pier row '+row);
  const a = line[i-1], b = line[i], t = (s-station(a))/(station(b)-station(a));
  const [x,z,y] = a.map((v,k)=>v+(b[k]-v)*t);
  const bottom = cast(x,z,y-2,1,underside), top = cast(x,z,y-1,-1,caps);
  assert.ok(Math.abs(y-1.55-bottom)<.01 && Math.abs(top-bottom)<.01,
    'pier contact at row '+row+' track '+track+' top '+top+' underside '+bottom);
}

// Keep survey stationing independent of the pier generator. Check every
// physical shaft in both directions and the width of the opening at water.
function trackAt(line,s) {
  const i=line.findIndex(p=>station(p)>s), a=line[i-1], b=line[i];
  const t=(s-station(a))/(station(b)-station(a));
  const [x,z,y]=a.map((v,k)=>v+t*(b[k]-v));
  return [(z-z0)*ux-(x-x0)*uz,y];
}
const at = (s,l,h) => new Vector3(x0+ux*s-uz*l,h,z0+uz*s+ux*l);
for (const [row,corners] of rows) {
  const s=supports[row], tracks=crossings[10].map(line=>trackAt(line,s));
  const [a,b,c,d,e,f]=tracks.map(([l])=>l), mid=(c+d)/2, foot=system.waterY;
  const piers = [[(a+b)/2,6.2],[mid,6.77],...(s<925 ? [[e,3.74],[f,3.74]] : [[(e+f)/2,3.35+(f-e)/2]])];
  assert.equal(corners.size,6*(piers.length+1),'missing foundation in row '+row);
  function side(l,h,sign,radius=0) {
    const far=radius ? radius+.2 : 4;
    ray.direction.set(radius ? -uz*sign : ux*sign,0,radius ? ux*sign : uz*sign).normalize();
    ray.origin.copy(at(s,l,h)).addScaledVector(ray.direction,-far);
    let distance=Infinity;
    for (const face of walls[row]) {
      if (ray.intersectTriangle(...face,true,hit)) distance=Math.min(distance,ray.origin.distanceTo(hit));
    }
    return far-distance;
  }
  const top = tracks[0][1]-1.55;
  for (const [l,w] of piers) {
    const arch = l===mid, legs = arch ? [l-4.63,l+4.63] : [l];
    const base = arch ? 6.16 : w*.85, span = arch ? 5.24 : w*.79;
    for (const sign of [-1,1]) {
      for (const x of legs) {
        assert.ok(Math.abs(side(x,foot+.1,sign)-(arch?2.62:2.58))<.01,'wet foundation '+[s,x]);
        const shoulder=side(x,top-.1,sign);
        assert.ok(shoulder>1.31 && shoulder<1.56,'missing bearing '+[s,x,top,shoulder]);
        const middle=side(x,(foot+top)/2,sign);
        assert.ok(middle>shoulder && middle<2,'shaft must taper '+[s,x,middle]);
      }
      // Check lateral profile at water, halfway up the shaft and near the
      // bearing. Feet of adjacent spans must remain distinct at the bend.
      const rim = arch ? .07 : .071;
      for (const fraction of [.005,.5,.995]) {
        const h=foot+(top-foot)*fraction;
        const width=fraction<rim ? w : base+(span-base)*(fraction-rim)/(1-rim);
        const edge=side(l,h,sign,w);
        assert.ok(Math.abs(edge-width)<.013,'lateral profile '+[s,l,h,edge,width]);
      }
    }
  }
  for (const sign of [-1,1]) {
    assert.equal(side(mid,foot+3,sign),-Infinity,'blocked water passage');
    assert.ok(side(mid,foot+5,sign)>1,'open arch crown');
    assert.equal(side(mid+sign*2,foot+3,1),-Infinity,'narrow arch');
  }
}
assert.equal(rows.size,supports.length);
assert.ok(Number.isFinite(minGap) && minGap>20,'pier clearance at bank roads '+minGap);

// Two paired peaks behind the flat single-track chords. A vertical ray
// farther north should meet only the low guard on a plate girder.
for (const s of [205,265,325,385,445,505,800]) {
  for (const [track,line] of crossings[10].entries()) {
    const [l,y]=trackAt(line,s), single=track>=4;
    const {x,z}=at(s,l+(single ? 2.55 : track%2 ? 2.15 : -2.15),0);
    const highest=cast(x,z,y+17,-1,envelope)-y;
    const target=s===800 ? 1.15 : single || s===325 || s===505 ? 9.26 : 14.25;
    assert.ok(Math.abs(highest-target)<.13,'truss profile '+[track,s,highest,target]);
  }
}

// Sweep a carriage along both faces of every turn. Test clipped faces rather
// than isolated stations: a long inner guard can enter a neighbouring train
// envelope in the middle of a bend with both endpoints beyond the sample.
function clip(points,axis,sign,edge) {
  const out=[];
  for (let i=0; i<points.length; i++) {
    const a=points[i], b=points[(i+1)%points.length];
    const d=(a[axis]-edge)*sign, e=(b[axis]-edge)*sign;
    if (d>=0) out.push(a);
    if ((d>0 && e<0) || (d<0 && e>0)) out.push(a.map((x,k)=>x+(b[k]-x)*d/(d-e)));
  }
  return out;
}
function clearanceOf(inside) {
  const violations=[];
  for (const [track,line] of crossings[10].entries()) for (let i=1; i<line.length; i++) {
    const [x,z,y] = line[i-1], [X,Z,Y] = line[i], length = Math.hypot(X-x,Z-z);
    const vx=(X-x)/length, vz=(Z-z)/length;
    for (const face of inside) {
      let polygon = face.map(p => {
        const s=(p.x-x)*vx+(p.z-z)*vz;
        return [s,(p.z-z)*vx-(p.x-x)*vz,p.y-y-(Y-y)*s/length];
      });
      // The rail head is +.47. Include a small margin around a 3.05 m
      // carriage with 6 m headroom, including the overhead cross ties.
      for (const [axis,sign,edge] of [[1,1,-1.6],[1,-1,1.6],[0,1,0],[0,-1,length],[2,1,.5],[2,-1,6.47]]) {
        polygon=clip(polygon,axis,sign,edge);
        if (!polygon.length) break;
      }
      if (polygon.length) violations.push([track,polygon.map(([u])=>station([x+vx*u,z+vz*u]))]);
    }
  }
  return violations;
}

assert.deepEqual(clearanceOf(envelope),[],'girder or guard inside train envelope');
system.dispose();
console.log('[PASS] Hangang rail, 12 approaches,',rows.size*6,'track bearings, nearest road edge',minGap.toFixed(2),'m');
