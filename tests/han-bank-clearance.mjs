// Han River Bridge lower roads. OSM way IDs and directions identify the
// five expressway links in this build. Elevations are game estimates.
import { placeStreetlights, POLE_H } from '../src/props/streetlight-placement.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { nodeulOffset, bridgeSurfaceAt, setHanBridgePacked, HAN_BRIDGE_PROFILES, getWorkerBridges } from '../src/han-geo.js';
import { roadCells, ChunkCollider, initTerrainOverview, pickY, chunkTerrainOffsets, createDeckSampler } from '../src/streamer.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { through } from './helpers/approach-lanes.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const ab = name => new Uint8Array(read(name)).buffer;
const m = JSON.parse(read('chunks/manifest.json'));
const river = JSON.parse(read('data/han-river.json'));
setHanBridgePacked(river.packed,river.rail);
const {x1,z1,ux,uz,decks:[upper]} = HAN_BRIDGE_PROFILES[river.bridges.findIndex(b => b[0] === '한강대교')];
const at = (s,l) => ({ x:x1+ux*s-uz*l, z:z1+uz*s+ux*l });
// Median elevation of the eight lanes at each station, rounded to 1 cm.
// NGII HD Map A2 links via V-World WFS (KOGL Type 1), A223AC719043 to
// 050, 009 to 016 and 001 to 008. The north crest also uses A2198F020018,
// 024, 015, 020 and A223AF023111, 109, 107, 113. The higher tolerance
// there allows for the modelled road and slab thickness below the deck.
const reference = [
  [39,19.12],[76,19.25],[125,19.35],[200,19.45],[250,19.43],[300,19.36],
  [675,18.79],[750,18.79],[820,18.80],[875,18.79],[990,18.73],[1014,18.72]
];
for (const [s,measured] of reference) for (const side of [-1,1]) {
  const {x,z}=at(s,nodeulOffset(s)+side*10);
  const y=bridgeSurfaceAt(x,z,0);
  assert.ok(Math.abs(y-measured)<(s>950 ? .75 : .25),'Hangang elevation '+[s,y,measured]);
}
let previousGrade;
for (let i=1;i<upper.grade.length;i++) {
  const [a,y]=upper.grade[i-1], [b,h]=upper.grade[i], grade=(h-y)/(b-a);
  assert.ok(Math.abs(grade)<.072,'Hangang approach grade '+[a,grade]);
  if (previousGrade!==undefined) assert.ok(Math.abs(grade-previousGrade)<.035,'Hangang abrupt grade change at '+a);
  previousGrade=grade;
}
const ov = ab(m.terrain.overview);
initTerrainOverview(m.grid, ov);
let res;
globalThis.self = {postMessage:r => {res=r;}};
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid:m.grid, overview:decodeTerrainOverview(ov),
  hanBridges:getWorkerBridges(), roofPalette:ROOF_PALETTE, tables:WORKER_TABLES,
  structs:ab('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
assert.equal(res.type, 'ready');
const roads = [];
const fetchPrev=globalThis.fetch;
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
let measured=0;
const coll = new ChunkCollider();
for (const [tx,tz] of [[-5,11],[-4,11],[-4,9],[-3,9],[-3,10]]) {
  const key = tx + ',' + tz;
  await self.onmessage({data:{type:'build',id:1,key,lod:'near',buffer:ab('chunks/c_'+tx+'_'+tz+'.bin'),
    hd:await hdChunk({tx,tz}), demBuf:ab('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(res.type, 'built');
  const {pos,detail}=res.road;
  if(tx===-4 && tz===11) {
    // TURN mutes all lane dividers. Check the visible outer half of the
    // eastern approach, leaving its overlap with through traffic open.
    const {col,uv}=res.road;
    let rows=0;
    for(let i=0;i<detail.length;i++)if(detail[i]===1185 && uv[2*i]>=0) {
      const x=pos[3*i]-x1,z=pos[3*i+2]-z1,s=x*ux+z*uz,l=z*ux-x*uz-nodeulOffset(s);
      if(l<28 || l>48 || s< -12 || s>7)continue;
      const turn=col[3*i]<0 && (Math.floor(-4*col[3*i])&256);
      assert.ok(!turn && col[3*i+1]>.82,'muted eastern approach '+[s,l]);
      if(uv[i*2]>1.46)rows++;
    }
    assert.ok(rows>=7,'missing eastern turn rows');
  }
  for (let i=0;i<detail.length;i++) if (detail[i]>=3 && detail[i]<=5) {
    measured++;
    const x=pos[3*i], z=pos[3*i+2], deck=bridgeSurfaceAt(x,z,0);
    if (deck!=null) {
      // A ground lane at Yongsan runs under the railway, which has no road
      // paint of its own. It must stay on the lower surface with headroom.
      const rail=river.rail[10].some(path=>path.slice(1).some(([b,d],j)=>{
        const [a,c]=path[j], dx=b-a, dz=d-c;
        const t=((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz);
        return t>=0 && t<=1 && Math.hypot(x-a-dx*t,z-c-dz*t)<3;
      }));
      assert.ok(rail && deck-1.85-pos[3*i+1]>4.5,'ambiguous deck paint '+[x,z,deck,pos[3*i+1]]);
    }
  }
  roads.push(...res.roadSegs.filter(r=>r.c===0));
  coll.setRoad(key,res.road);
  coll.setChunk(key,res.coll);
}
// The top of each open cut used to leave a slice of water between
// the ramp and the clipped ground road. Probe the facing triangles,
// since falling back to terrain hides this defect from surfaceAt().
{
  const {triHitY}=await import('../src/streamer.js');
  const {decodeTerrainTile,fineHeight}=await import('../src/chunk-decode.js');
  const banks=[0,1].map(tx=>decodeTerrainTile(read('chunks/height_'+tx+'_6.bin')));
  const terrain=(x,z)=>fineHeight(banks[x<1000 ? 0 : 1],x,z);
  const meshes=[];
  for (const tx of [1,2]) {
    const tz=13, key=tx+','+tz;
    const [demBuf,...extraDemBufs]=chunkTerrainOffsets(tx,tz).map(([i,j])=>
      ab('chunks/height_'+((tx>>1)+i)+'_'+((tz>>1)+j)+'.bin'));
    await self.onmessage({data:{type:'build',id:3,key,lod:'near',
      buffer:ab('chunks/c_'+tx+'_'+tz+'.bin'),hd:await hdChunk({tx,tz}),demBuf,extraDemBufs}});
    assert.equal(res.type,'built',res.error);
    meshes.push(res.road);
    // The bank grid includes the top of an elevated road in places.
    // Test the actual profile on both sides of the join at x=1022.4.
    const deck=res.roadSegs.find(r=>r.ys && r.c===0 && r.w===12.5 &&
      r.pts.some(([x,z])=>Math.hypot(x-1022.4,z-6687.5)<.1));
    assert.ok(deck,'Missing southern deck '+tx);
    const {pts,ys}=deck;
    for (let i=1;i<pts.length;i++) {
      const [x,z]=pts[i-1], dx=pts[i][0]-x, dz=pts[i][1]-z, len=Math.hypot(dx,dz);
      for (let j=0;j<=6;j++) for (let d=-6;d<=6;d++) {
        const a=x+j/6*dx-d*dz/len, b=z+j/6*dz+d*dx/len;
        const y=ys[i-1]+j/6*(ys[i]-ys[i-1]);
        assert.ok(terrain(a,b)<y-.09,'Ground above Olympic-daero '+[a,b,y]);
      }
    }
  }
  // The upper park path changes tile at a bend. Its two halves
  // used to leave a triangle of grass on the outside.
  for (const z of [6652,6653.2,6654.65]) for (let k=-8;k<=8;k++) {
    const x=1001+k/20;
    let found=false;
    for (const {idx,pos:p,detail} of meshes) for (let i=0;i<idx.length;i+=3) {
      if (detail[idx[i]] || Math.abs(p[idx[i]*3]-x)>8) continue;
      const y=triHitY(p,idx[i]*3,idx[i+1]*3,idx[i+2]*3,x,z);
      if (y>11 && y<12) { found=true; break; }
    }
    assert.ok(found,'Gap in park path '+[x,z]);
  }
  for (const [x,z,dx,dz] of [[1000,6669.4,129,-33.4],[606.2,6840.8,-15.4,3.5]]) {
    const length=Math.hypot(dx,dz), u=dx/length, v=dz/length, faces=[];
    for (const {pos:p,idx} of meshes) for (let i=0;i<idx.length;i+=3) {
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      if (Math.abs(p[a]-x)>14 || Math.abs(p[a+2]-z)>14) continue;
      if ((p[b]-p[a])*(p[c+2]-p[a+2]) >= (p[b+2]-p[a+2])*(p[c]-p[a])) continue;
      faces.push([p,a,b,c]);
    }
    // Both eastern barriers and the riverside barrier at the west exit
    // meet the top of the cut. The other side opens into a merge.
    for (const d of x===1000 ? [-8.45,8.45] : [8.45]) for (let k=0;k<=16;k++) {
      const X=x+u*k/10-v*d, Z=z+v*k/10+u*d;
      const top=x===1000 ? 16.89 : 16.33;
      assert.ok(faces.some(([p,a,b,c])=>Math.abs(triHitY(p,a,b,c,X,Z)-top)<.09),
        'Gap in Seorae wall '+[x,z,d,k]);
    }
    for (const d of [-6,-3,0,3,6]) {
      let prev;
      for (let k=-10;k<=30;k++) {
        const X=x+u*k/20-v*d, Z=z+v*k/20+u*d;
        let y=-Infinity;
        for (const [p,a,b,c] of faces) {
          const h=triHitY(p,a,b,c,X,Z);
          if (h<16.5 && h>y) y=h;
        }
        assert.ok(y>15 && (prev===undefined || Math.abs(y-prev)<.04),'Seorae ramp seam '+[X,Z,prev,y]);
        prev=y;
      }
    }
  }
  // Both levels of Seoraeseom underpass. The former road floor
  // was only 1.1 m above the path. A rail also ran above the roof.
  const {pos:p,idx,detail}=meshes[0], section=[];
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i];
    if (Math.abs(p[3*a]-916)>17 || Math.abs(p[3*a+2]-6701)>30) continue;
    section.push([3*a,3*idx[i+1],3*idx[i+2],detail[a]]);
  }
  // The road material has a slope bias. Under the deck it needs the
  // distance to the portal on both walls, including the lower corners.
  const coveredWall=new Set(), coveredFloor=-.75;
  let shelteredCorners=0;
  for (const face of section) for (const i of face.slice(0,3)) {
    const x=p[i]-911.9, z=p[i+2]-6679.1, s=.184*x+.983*z, d=.983*x-.184*z;
    if (s<-.1 || s>24 || p[i+1]>13.95 || Math.abs(Math.abs(d)-1.8)>.04) continue;
    // Floors meet the wall at the lower corners. The floor tag is valid
    // only on a horizontal, walkable face below the ceiling.
    if (detail[i/3]===coveredFloor) {
      const [a,b,c]=face;
      assert.ok(p[i+1]<12 && s>2.85,'Covered floor outside the passage');
      assert.ok(Math.abs((p[b]-p[a])*(p[c+2]-p[a+2])-(p[c]-p[a])*(p[b+2]-p[a+2]))>.01,
        'Floor tag on a vertical wall');
      shelteredCorners++;
      continue;
    }
    const run=(-1-detail[i/3])*128;
    if (s<3) assert.equal(run,0,'Open wall behind roof at '+[s,d]);
    if (s>4 && p[i+1]<11.5 && run>0) {
      assert.ok(Math.abs(run-(s-3))<.12,'Wrong portal distance at '+[s,d,run]);
      coveredWall.add(Math.sign(d)*Math.round(s));
    }
  }
  assert.ok(shelteredCorners>0,'Missing covered floor under the road');
  for (const side of [-1,1]) for (const s of [6,12,19]) {
    assert.ok(coveredWall.has(side*s),'Unmarked wall under the road at '+[side,s]);
  }
  for (const s of [6,12,19,30,35]) for (const d of [-1.93,0,1.93]) {
    const x=911.9+.184*s+.983*d, z=6679.1+.983*s-.184*d;
    let floor=-Infinity, roof=-Infinity, road=-Infinity, top=-Infinity;
    for (const [a,b,c,kind] of section) {
      const y=triHitY(p,a,b,c,x,z);
      if (!(y>10 && y<17)) continue;
      if (kind>10) road=Math.max(y,road);
      if (kind!==coveredFloor && (kind > -1 || kind < -1.375)) continue;
      top=Math.max(y,top);
      if (y<12) floor=Math.max(y,floor);
      else if (y<14) roof=Math.max(y,roof);
    }
    if (!d) assert.ok(roof-floor>2.6 && roof-floor<2.8,'Closed passage at '+[x,z,floor,roof]);
    if (s<20) {
      assert.ok(top>13 && road-top>.4 && road<15,'Rail above road at '+[x,z,road,top]);
      if (!d) assert.ok(road-floor>3.3,'Road crosses footpath at '+[x,z,road,floor]);
    }
  }
  // The north apron must meet both surfaces across the usable width.
  // Check facing triangles so neither the underlying grass nor a skirt
  // can stand in for a walkable path.
  const apron=section.filter(([a,b,c])=>p[a+2]<6682 &&
    (p[b]-p[a])*(p[c+2]-p[a+2])<(p[b+2]-p[a+2])*(p[c]-p[a]));
  for (const d of [-1.65,0,1.65]) {
    let last=0;
    for (let i=-56;i<=3;i++) {
      const x=911.9+.184*i/20+.983*d, z=6679.1+.983*i/20-.184*d;
      let y=-Infinity;
      for (const [a,b,c] of apron) {
        const h=triHitY(p,a,b,c,x,z);
        if (h<11.5) y=Math.max(y,h);
      }
      const gap=y-terrain(x,z);
      assert.ok(gap>.01 && gap<.10 && (!last || Math.abs(y-last)<.03),'Seorae apron '+[x,z,y,gap]);
      last=y;
    }
  }
  // NGII B223AD000313, 835, 836, 838, 314 in game metres. Read
  // the material coordinates after the HD overlay has split its faces.
  const lanesAt=[[],[],[],[]];
  for (const mesh of meshes) {
    const {detail,idx}=mesh;
    for (let i=0;i<idx.length;i+=3) {
      const code=detail[idx[i]], n=Math.round((code-Math.round(code))*32);
      if (code>10 && (n===2 || n===3)) lanesAt[n].push([mesh,idx[i],idx[i+1],idx[i+2]]);
    }
  }
  function divider(x,z,lanes,slot=1,solid=false) {
    for (const [{pos:p,detail,uv,col},a,b,c] of lanesAt[lanes]) {
      const code=detail[a];
      const y=triHitY(p,a*3,b*3,c*3,x,z);
      if (!(y>7 && y<17)) continue;
      const read=k=>triHitY([a,b,c].flatMap(v=>[p[v*3],uv[v*2+k]*5,p[v*3+2]]),0,3,6,x,z);
      const span=Math.floor(Math.round(code)/16)*.2-1;
      assert.equal(detail[b],code);
      assert.equal(detail[c],code);
      const d=read(0)-span*(slot/lanes-.5);
      assert.ok(Math.abs(d)<.32,'Seorae divider '+[x,z,d]);
      // A second survey strip used to mask both halves of each quad,
      // though its paint reached only one. Check the bits read by vHdPaint.
      for (const v of [a,b,c]) {
        assert.equal(Math.round(Math.abs(col[3*v+2])) & (2<<slot),0,'Masked divider '+[x,z]);
        assert.equal(col[3*v+1],1,'Junction fade '+[x,z]);
        if (slot===1) assert.equal(col[3*v]<0,solid,'Seorae solid '+[x,z]);
      }
      return read(1);
    }
    assert.fail('Missing Seorae lane surface '+[x,z]);
  }
  // Follow B223AD000313 across the east ramp. Sample every 5 cm along
  // the line to catch breaks inside a single triangle. rdDash draws 3 m
  // in each 8 m period. The first and last runs can be partial.
  const length=Math.hypot(126.83,29.18), runs=[];
  for (let i=0;i<=2100;i++) {
    const s=i/20, x=1053.68-s*126.83/length, z=6654.99+s*29.18/length;
    const paint=divider(x,z,2)%8<3;
    if (runs.at(-1)?.paint!==paint) runs.push({paint,steps:0});
    runs.at(-1).steps++;
  }
  assert.ok(runs.length>=26,'Missing dashes at Seorae');
  for (const {paint,steps} of runs.slice(1,-1))
    assert.ok(Math.abs(steps/20-(paint?3:5))<.15,'Broken Seorae dash '+[paint,steps/20]);
  for (const [x,z] of [[916,6686.7],[889,6693.94]]) divider(x,z,2);
  for (const [x,z] of [[838,6719.4],[752,6771.31],[671.3,6820.28],[649.9,6831.13]]) divider(x,z,2,1,true);
  divider(625,6839.45,3,1,true);
  divider(625,6835.82,3,2);
  divider(510,6861.36,3,2);
  for (const [lanes,points] of [
    [2,[[1001,6667.14],[1000,6667.38],[999,6667.6]]],
    [3,[[607,6843.7],[606.2,6843.89],[605,6844.16]]]
  ]) {
    let last;
    for (const [x,z] of points) {
      const t=divider(x,z,lanes);
      if (last) assert.ok(Math.abs(t-last.t-Math.hypot(x-last.x,z-last.z))<.05,'dash phase at '+x);
      last={x,z,t};
    }
  }
}
globalThis.fetch=fetchPrev;
assert.ok(measured>0,'HD paint never reached the Han roads');
console.log('Han approach paint vertices',measured);
// Each western Olympic-daero seam must join an incoming and an outgoing
// link at the same height, with a drivable grade on both sides of the cut.
let maxGrade = 0;
for (const [x,z] of [[-1990.6,5754.9], [-1996.6,5769.7], [-2003.1,5778.8]]) {
  const ends = [];
  for (const {pts,ys} of roads) {
    if (!ys) continue;
    for (const index of [0,pts.length-1]) {
      if (Math.hypot(pts[index][0]-x,pts[index][1]-z) > .2) continue;
      ends.push({entry:index===0, y:ys[index]});
      for (let i=1; i<pts.length; i++) {
        const [a,b] = pts[i-1], [c,d] = pts[i];
        const grade = Math.abs(ys[i]-ys[i-1])/Math.hypot(c-a,d-b);
        assert.ok(grade <= .06, 'Olympic-daero grade '+grade+' at '+a+','+b);
        maxGrade = Math.max(maxGrade,grade);
      }
    }
  }
  const seam = 'Olympic-daero seam at '+x+','+z;
  assert.equal(ends.length,2,seam);
  assert.notEqual(ends[0].entry,ends[1].entry,seam);
  assert.ok(Math.abs(ends[0].y-ends[1].y)<.02,seam);
}

// The worker retains directions but drops OSM IDs. Use bridge-local station
// and heading to locate the source ways, then sample their actual polylines.
// The southern approaches run obliquely across the bridge axis. Tracking
// that slope keeps the two parallel eastbound carriageways apart.
const sl = ([x,z]) => [(x-x1)*ux+(z-z1)*uz,(z-z1)*ux-(x-x1)*uz];
const segments = [];
for (const r of roads) for (let i=1;i<r.pts.length;i++) {
  const [u,v]=sl(r.pts[i-1]), [m,n]=sl(r.pts[i]);
  if (Math.abs(n-v) > Math.abs(m-u)) segments.push({u,v,m,n,r,i});
}
const specs = [
  [228476234,36,1],[1384129336,48,1],[228476242,63,-1], // Olympic-daero
  [474954574,987,1],[37395723,1006,-1] // Gangbyeonbuk-ro
];
const failures=[];
let total=0, south=Infinity, north=Infinity;
// Drive the center and both flanks, leaving 2.4m to each outer edge.
// Every step uses the previous elevation to avoid switching decks.
for (const [way,station,dir] of specs) for (const side of [0,-1,1]) {
  let prior = null, min = Infinity, worst=0, gaps=0, covered=0, blocks=0, missing=0;
  const samples=[];
  for (let t=-80;t<=80;t++) {
    const l = -12 + dir*t;
    let best, delta=6;
    const axis = station<100 ? station+.075*(l+12) : station+.02*(l+12);
    for (const {u,v,m,n,r,i} of segments) {
      const f=(l-v)/(n-v);
      if (f<0 || f>1 || (n-v)*dir<0) continue;
      const s=u+f*(m-u), d=Math.abs(s-axis);
      if (d>=delta) continue;
      best={s:s+side*(r.w/2-2.4),y:r.ys && r.ys[i-1]+f*(r.ys[i]-r.ys[i-1])};
      delta=d;
    }
    if (!best) { missing++; continue; }
    const p=at(best.s,l), h=heightAt(p.x,p.z), base=prior ?? best.y ?? h+.105;
    const y=coll.roadAt(p.x,p.z,base+3.2,base), deck=bridgeSurfaceAt(p.x,p.z,0);
    if (!Number.isFinite(y)) { gaps++; continue; }
    total++;
    const ceiling = coll.roadCeilAt(p.x,p.z,y,y+10);
    if (deck!=null) {
      covered++;
      min=Math.min(min,deck-upper.t-y,ceiling-y);
      if (ceiling > deck-upper.t+.01) gaps++;
    }
    if (h>y+.1 || ceiling<y+4.5) gaps++;
    if (coll.push({...p},1.7,y+.6)) blocks++;
    const next=pickY(h,y,prior ?? y);
    if (prior!=null) worst=Math.max(worst,Math.abs(next-prior));
    prior=next;
    if (!(t%20)) samples.push([l,best.s,h,y,deck??0].map(a=>a.toFixed(1)).join(','));
  }
  if (station<100) south=Math.min(south,min);
  else north=Math.min(north,min);
  const report={way,side,clearance:+min.toFixed(2),step:+worst.toFixed(2),gaps,covered,blocks,missing};
  if (min<4.5 || worst>.15 || gaps || covered<50 || blocks || missing) failures.push(report);
  if (process.env.BANK_DEBUG) console.log(JSON.stringify(report));
  if(process.env.BANK_DEBUG) console.log('l,s,h,y,deck',samples.join(' '));
}
assert.deepEqual(failures,[]);

// The actual outer lanes run closer to the abutments than the centre
// and two flanks checked above. Include the short fifth lane at the merge.
let surveyed=0;
for (const name of ['northEast','northWest','northMerge','southEastInner','southEastOuter','southWest']) {
  surveyed+=through(coll,name,-100,60,(l,s)=>at(s,l),name.startsWith('north') ?
    (x,z)=>heightAt(x,z)+.1 : ()=>11.75);
}
assert.ok(surveyed>=18*320);
console.log('Han surveyed lower lanes',surveyed);

// A low camera looking north saw 10 m poles sticking through the deck.
// Isolate the real lower-road fill pass from unrelated pavement exclusions.
const lampsAt = (ways, ground) => placeStreetlights({
  roads:ways, cx:-1473, cz:4997, R:120, maxCount:500, heightAt:ground,
  coverAt:()=>0, isBlocked:()=>false, requireSidewalk:true
});
const lamps = lampsAt(roads,heightAt);
assert.ok(lamps.length > 0, 'nearby expressway lights disappeared');
for (const {x,z,y} of lamps) {
  const top = bridgeSurfaceAt(x,z,0);
  assert.ok(top == null || y >= top || y+POLE_H < top-upper.t, 'pole intersects Han deck at '+x+','+z);
}
// Exercise the regular sidewalk pass with identical plan geometry on three
// levels. Keep lights on an overpass and where the underpass is tall enough.
const across = [{c:1,w:16,pts:[-21,1].map(l=>{const {x,z}=at(992,l);return [x,z];})}];
assert.equal(lampsAt(across,()=>12.4).length,0,'regular poles penetrate deck');
assert.ok(lampsAt(across,()=>24).length>0,'overpass lost lights');
assert.ok(lampsAt(across,()=>6).length>0,'high clearance lost lights');
console.log('[PASS] Han banks: '+total+' lower-road samples, south '+south.toFixed(2)+' m, north '+north.toFixed(2)+' m minimum clearance, 3 western joins, peak grade '+(100*maxGrade).toFixed(2)+'%, '+lamps.length+' clear lamps');

// Stay on the main deck in both directions while crossing the bank roads.
// Carry forward the player's elevation rather than picking the highest surface.
for (const side of [-1,1]) {
  let prior, worst=0, blocks=0, step=0, n=0;
  for (let i=-8;i<=upper.sB-upper.sA+8;i++) {
    const s=side>0 ? upper.sA+i : upper.sB-i;
    const p=at(s,nodeulOffset(s)+side*7);
    const deck=bridgeSurfaceAt(p.x,p.z,0,prior==null ? Infinity : prior+2.8);
    const onDeck=s>=upper.sA && s<=upper.sB;
    if (onDeck) assert.ok(Number.isFinite(deck),'main deck missing at '+s);
    const base=prior ?? heightAt(p.x,p.z);
    const road=coll.roadAt(p.x,p.z,base+2.8,base);
    const next=pickY(heightAt(p.x,p.z),road,base);
    // The ramp feet are embedded in the approach terrain.
    if (onDeck && s>upper.sA+15 && s<upper.sB-15) worst=Math.max(worst,Math.abs(next-deck));
    step=Math.max(step,Math.abs(next-base));
    if (coll.push({...p},1.7,next+.6)) blocks++;
    prior=next;
    n++;
  }
  assert.ok(step<=.2 && worst<=.1 && blocks===0,JSON.stringify({side,n,worst,step,blocks}));
  console.log('Hangang main deck',side,n,'samples, peak step',step.toFixed(2),'m');
}

// Hangang south. Station and signed offset from the bent deck axis, metres.
// NGII A2 via V-World WFS (KOGL Type 1), both outer lanes, the inner
// northbound approach and the turning lane across the mouth of the bridge.
for (const [lane,path] of [
  ['A223AC719055/064', [[6,-17.08],[-4,-17.49],[-12,-18.14],[-20,-18.89]]],
  ['A223AC719057', [[-20,16.2],[-12,17.43],[0,18.85],[6,19.25]]],
  ['A223AC719059', [[-20,5.3],[-4,7.84],[0,8.5],[6,9.31]]],
  ['A223AC719060', [[-20,-18.39],[-8,-5.5],[-3,-.1],[0,3.24],[6,7.92]]]
]) {
  let last, underpass=false;
  for (let i=1;i<path.length;i++) {
    const [a,u]=path[i-1], [b,v]=path[i], n=Math.ceil(Math.hypot(b-a,v-u)*4);
    for (let j=1;j<=n;j++) {
      const s=a+(b-a)*j/n, p=at(s,nodeulOffset(s)+u+(v-u)*j/n);
      const ground=heightAt(p.x,p.z), base=last ?? bridgeSurfaceAt(p.x,p.z,0) ?? ground;
      const y=pickY(ground,coll.roadAt(p.x,p.z,base+2.8,base),base);
      const msg=lane+' at '+s+' m, '+base+' to '+y;
      if (last!=null) assert.ok(Math.abs(y-last)<.06,msg);
      assert.ok(!coll.push({...p},1.7,y+.6),msg);
      if (Math.abs(s+11)<.25) {
        const ceil=coll.roadCeilAt(p.x,p.z,y+.15,y+10);
        const over=coll.roadAt(p.x,p.z,28,25);
        assert.ok(Number.isFinite(ceil) && ceil-y>4.5 && over>ceil && over<26,msg);
        underpass=true;
      }
      last=y;
    }
  }
  assert.ok(underpass,lane);
}
{
  const p=at(6,nodeulOffset(6));
  assert.ok(coll.push({...p},1.7,bridgeSurfaceAt(p.x,p.z,0)+.6),'median beyond junction');
}

// NGII A2 A223AD681002 and A2242C970013 (V-World WFS, KOGL Type 1).
// Follow both wheel tracks across the abutment and the western tile seam.
for(const [lane,path] of [
  ['west',[[18,-16.7],[13.6,-17.35],[9.4,-18.1],[5,-19.95],[2.3,-22.4],[-.17,-27.54],
    [-1.63,-31.77],[-2.13,-35.7],[-1.8,-49.2],[-1.37,-63.6],[-1.1,-76.2],[-1.3,-84.7]]],
  ['east',[[-4.23,41.23],[-2.42,37.2],[.06,32.33],[3.36,26.41],[6.68,22.49],[10.47,20.69],[17.5,19.71]]]
])for(const side of [-1,0,1]) {
  let last;
  for(let i=1;i<path.length;i++) {
    const [a,u]=path[i-1], ds=path[i][0]-a, dl=path[i][1]-u;
    const len=Math.hypot(ds,dl), n=Math.ceil(len*5);
    for(let j=0;j<=n;j++) {
      const s=a+ds*j/n-side*dl/len, l=u+dl*j/n+side*ds/len;
      const p=at(s,nodeulOffset(s)+l), ground=heightAt(p.x,p.z);
      const base=last ?? bridgeSurfaceAt(p.x,p.z,0) ?? ground;
      const road=coll.roadAt(p.x,p.z,base+2.8,base), y=pickY(ground,road,base);
      const msg=lane+' turn '+[side,s,l,base,y];
      assert.ok(Number.isFinite(road) && (last==null || Math.abs(y-last)<.06),msg);
      assert.ok(!coll.push({...p},1.7,y+.6),msg);
      last=y;
    }
  }
}
for(const [s,l] of [[14,25],[14,-25],[2,-40]]) {
  const p=at(s,nodeulOffset(s)+l), y=coll.roadAt(p.x,p.z,20,17);
  assert.ok(coll.push({...p},1.7,y+.6),'unguarded turn edge '+[s,l]);
}

// The owner of the road can lie beyond the usual 40 m collision reach.
// Load the same neighbouring DEM pages as the renderer. Exercise the two
// through directions and remove the owner while the adjacent road remains.
{
  const parts = new Map();
  for (const [tx,tz] of [[-5,7],[-5,8],[-5,9],[-4,9],[-3,9],[-3,10],[-2,10],[-1,10]]) {
    const key=tx+','+tz;
    const [demBuf,...extraDemBufs]=chunkTerrainOffsets(tx,tz).map(([i,j])=>
      ab('chunks/height_'+((tx>>1)+i)+'_'+((tz>>1)+j)+'.bin'));
    await self.onmessage({data:{type:'build',id:2,key,lod:'near',
      buffer:ab('chunks/c_'+tx+'_'+tz+'.bin'),demBuf,extraDemBufs}});
    assert.equal(res.type,'built');
    const staged=roadCells(tx,tz,res.roadSegs,true);
    let step=staged.next();
    while (!step.done) step=staged.next();
    assert.deepEqual(step.value,roadCells(tx,tz,res.roadSegs,false).next().value,'same road index across frames');
    coll.setRoad(key,res.road,res.roadSegs,step.value);
    coll.setChunk(key,res.coll);
    parts.set(key,{tx,tz,lod:'near',rs:res.roadSegs,road:res.road});
  }
  const project=(l,s)=>at(s,l), ground=(x,z)=>heightAt(x,z)+.11;
  let n=through(coll,'northEast',400,460,project,ground);
  n+=through(coll,'northWest',-600,-520,project,ground);
  const key='-2,10', owner=parts.get(key);
  const check=()=>coll.roadAt(-1081,5164,ground(-1081,5164)+2.8,ground(-1081,5164));
  assert.ok(Number.isFinite(check()),'missing Ichon road');
  // Dense tiles must yield before publishing. Dropping a replacement
  // part way through cannot make the old road disappear.
  const pending=roadCells(owner.tx,owner.tz,Array(65).fill({c:1,w:9,pts:[[-1120,5160],[-860,5160]]}),true);
  assert.equal(pending.next().done,false);
  pending.return();
  assert.ok(Number.isFinite(check()),'replacement visible before commit');
  coll.setRoad(key,null);
  assert.equal(check(),-Infinity,'stale road after eviction');
  coll.setRoad(key,owner.road,owner.rs);
  assert.ok(Number.isFinite(check()),'road not restored');
  const deck=createDeckSampler(parts,()=>parts.size);
  const above=(x,z,dx,dz)=>deck(x,z,Infinity,2.8,dx,dz,0);
  for (const name of ['northForkInner','northForkOuter']) {
    let covered=0;
    n+=through(coll,name,-800,-620,project,(x,z)=>{
      const base=ground(x,z), top=deck(x,z,Infinity,2.8);
      if (Number.isFinite(top)) {
        assert.ok(top-base>5.8,'low ramp '+[name,x,z,base,top]);
        covered++;
      }
      return base;
    });
    assert.ok(covered>30,'missing ramp over '+name);
  }
  // At Wonhyo the high ramp crosses the bank, then takes the inside
  // lane. Check all four lanes underneath and all five after the join.
  const across=(z,x)=>({x,z});
  n+=through(coll,'wonhyoMain',3860,4340,across,above);
  n+=through(coll,'wonhyoArm',4120,4400,across,above);
  n+=through(coll,'wonhyoAfter',4360,4400,across,above);
  n+=through(coll,'northApproach',-909,-869,project,above);
  n+=through(coll,'northFly',-900,-680,project,above);
  n+=through(coll,'northEast',-840,-600,project,above);
  // Verify the two underpass lanes independently of the ramp height.
  // A2 050 crosses 587 and 588 with a measured difference near 6.5 m.
  let under=0;
  n+=through(coll,'northUnder',506,586,project,(x,z)=>{
    const base=ground(x,z), y=coll.roadAt(x,z,base+2.8,base);
    const ceiling=coll.roadCeilAt(x,z,y,y+10);
    if (Number.isFinite(ceiling)) {
      assert.ok(ceiling-y>5,'Ichon underpass clearance '+[x,z,ceiling-y]);
      under++;
    }
    return base;
  });
  assert.ok(under>25,'Ichon underpass did not pass beneath ramp');
  n+=through(coll,'northEntry',420,800,project,above);
  n+=through(coll,'northEntry',820,920,project,ground);
  n+=through(coll,'northEast',820,920,project,ground);
  n+=through(coll,'northJoined',940,1120,project,ground);
  console.log('Ichon cross section and ownership samples',n);
}

// A flight over Dohwa-dong used to show a 10 m staircase of black water
// and dots of sky along the tile joins. Probe the rendered strip and DEM,
// including the north channel, the lagoon and the island between them.
{
  const { setHanRiverData } = await import('../src/hanriver.js'), { buildHanRiverSystem } = await import('../src/han-river-build.js');
  const { dryHanBank } = await import('../src/streamer.js');
  const { decodeTerrainTile } = await import('../src/chunk-format.js');
  const { Scene, Raycaster, Vector3 } = await import('three');
  setHanRiverData(river);
  const system = buildHanRiverSystem(new Scene(),m.origin);
  const water = system.group.getObjectByName('han-water');
  const terrain = new Map();
  const bank = (i,j) => {
    const k=i+'_'+j;
    if (!terrain.has(k)) terrain.set(k,dryHanBank(decodeTerrainTile(ab('chunks/height_'+k+'.bin'),1)));
    return terrain.get(k);
  };
  const at = (d,x,z) => d.heights[(x-d.x0)/d.cell+d.n*((z-d.z0)/d.cell)];
  // The east tip of Bamseom must meet the river without a one-cell cliff.
  const tip = bank(-4,3);
  for (const z of [3260,3400]) {
    for (let x=-3870; x < -3820; x+=10) {
      assert.ok(Math.abs(at(tip,x,z)-at(tip,x+10,z))<5, 'bank discontinuity '+[x,z]);
    }
  }
  let samples=0;
  for (const [x,z] of [[-4370,2780],[-4100,2850],[-4000,3000],[-3770,3000],[-3450,3100],[-3600,3150],[-3800,3600],[-4500,3400]]) {
    const d=bank(Math.floor(x/1000),Math.floor(z/1000));
    assert.ok(at(d,x,z)<system.waterY,'exposed bed '+[x,z,at(d,x,z)]);
    const hits=new Raycaster(new Vector3(x,40,z),new Vector3(0,-1,0)).intersectObject(water);
    assert.ok(hits.length && hits[0].uv.x>.06 && hits[0].uv.x<.94,'missing or faded Han surface '+[x,z,hits[0]?.uv.x]);
    assert.ok(Math.abs(hits[0].point.y-system.waterY)<.001);
  }
  for (const [x,z] of [[-4090,3200],[-4100,3140],[-3300,2900]]) {
    assert.ok(at(bank(Math.floor(x/1000),Math.floor(z/1000)),x,z)>system.waterY,'submerged bank '+[x,z]);
  }
  for (let x=-4800;x<=-3200;x+=10) {
    const i=Math.floor(x/1000);
    for (const z of [2990,3000,3010]) assert.equal(at(bank(i,2),x,z),at(bank(i,3),x,z),'tile crack at '+[x,z]);
    samples++;
  }
  for (let z=2750;z<=3600;z+=10) {
    const j=Math.floor(z/1000);
    for (const x of [-4010,-4000,-3990]) assert.equal(at(bank(-5,j),x,z),at(bank(-4,j),x,z),'tile crack at '+[x,z]);
    samples++;
  }
  system.dispose();
  console.log('PASS Bamseom water and banks, coincident tile edges',samples);
}
